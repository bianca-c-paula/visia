import AppKit
import AVFoundation
import CoreAudio
import WebKit

// MARK: - Default-input switcher (BlackHole enquanto o app vive)

enum InputSwitcher {
    private static var saved: AudioDeviceID = 0

    private static var addr = AudioObjectPropertyAddress(
        mSelector: kAudioHardwarePropertyDefaultInputDevice,
        mScope: kAudioObjectPropertyScopeGlobal,
        mElement: kAudioObjectPropertyElementMain)

    static func findDevice(named fragment: String) -> AudioDeviceID? {
        var listAddr = AudioObjectPropertyAddress(
            mSelector: kAudioHardwarePropertyDevices,
            mScope: kAudioObjectPropertyScopeGlobal,
            mElement: kAudioObjectPropertyElementMain)
        var size: UInt32 = 0
        AudioObjectGetPropertyDataSize(AudioObjectID(kAudioObjectSystemObject), &listAddr, 0, nil, &size)
        var devices = [AudioDeviceID](repeating: 0, count: Int(size) / MemoryLayout<AudioDeviceID>.size)
        AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &listAddr, 0, nil, &size, &devices)
        for dev in devices {
            var nameAddr = AudioObjectPropertyAddress(
                mSelector: kAudioObjectPropertyName,
                mScope: kAudioObjectPropertyScopeGlobal,
                mElement: kAudioObjectPropertyElementMain)
            var cf: CFString = "" as CFString
            var csize = UInt32(MemoryLayout<CFString>.size)
            let err = withUnsafeMutablePointer(to: &cf) {
                AudioObjectGetPropertyData(dev, &nameAddr, 0, nil, &csize, $0)
            }
            if err == noErr, (cf as String).contains(fragment) { return dev }
        }
        return nil
    }

    static func useBlackHole() {
        guard let bh = findDevice(named: "BlackHole") else { return }
        var sz = UInt32(MemoryLayout<AudioDeviceID>.size)
        AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &addr, 0, nil, &sz, &saved)
        var dev = bh
        AudioObjectSetPropertyData(AudioObjectID(kAudioObjectSystemObject), &addr, 0, nil, sz, &dev)
    }

    static func restore() {
        guard saved != 0 else { return }
        var dev = saved
        AudioObjectSetPropertyData(AudioObjectID(kAudioObjectSystemObject), &addr, 0, nil,
                                   UInt32(MemoryLayout<AudioDeviceID>.size), &dev)
    }
}

// MARK: - Auto-setup da saída (cria multi-output "Visia" e restaura ao sair)
//
// Segue a saída que a pessoa escolher enquanto o app vive: trocou pra Edifier
// (ou o Bluetooth conectou e o macOS trocou sozinho), o agregado é refeito em
// volta dela. Sem isso o som ia direto pro Bluetooth, o BlackHole ficava mudo
// e o visual parava.

enum OutputSetup {
    private static var savedOutput: AudioDeviceID = 0
    private static let aggUID = "visia-auto-out"
    private static var logFn: (String) -> Void = { _ in }
    private static var pending: DispatchWorkItem?
    private static var stopping = false
    private static var lastRate: Double = 0
    // a captura do WebKit nasce presa ao rate do BlackHole; se ele muda, chegam zeros
    static var onRateChanged: ((Double) -> Void)?

    private static var outAddr = AudioObjectPropertyAddress(
        mSelector: kAudioHardwarePropertyDefaultOutputDevice,
        mScope: kAudioObjectPropertyScopeGlobal,
        mElement: kAudioObjectPropertyElementMain)

    private static var devicesAddr = AudioObjectPropertyAddress(
        mSelector: kAudioHardwarePropertyDevices,
        mScope: kAudioObjectPropertyScopeGlobal,
        mElement: kAudioObjectPropertyElementMain)

    private static func stringProp(_ dev: AudioDeviceID, _ selector: AudioObjectPropertySelector) -> String {
        var addr = AudioObjectPropertyAddress(
            mSelector: selector,
            mScope: kAudioObjectPropertyScopeGlobal,
            mElement: kAudioObjectPropertyElementMain)
        var cf: CFString = "" as CFString
        var size = UInt32(MemoryLayout<CFString>.size)
        let err = withUnsafeMutablePointer(to: &cf) {
            AudioObjectGetPropertyData(dev, &addr, 0, nil, &size, $0)
        }
        return err == noErr ? cf as String : ""
    }

    private static func deviceName(_ dev: AudioDeviceID) -> String { stringProp(dev, kAudioObjectPropertyName) }
    private static func deviceUID(_ dev: AudioDeviceID) -> String { stringProp(dev, kAudioDevicePropertyDeviceUID) }

    private static func allDevices() -> [AudioDeviceID] {
        var size: UInt32 = 0
        AudioObjectGetPropertyDataSize(AudioObjectID(kAudioObjectSystemObject), &devicesAddr, 0, nil, &size)
        var devices = [AudioDeviceID](repeating: 0, count: Int(size) / MemoryLayout<AudioDeviceID>.size)
        AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &devicesAddr, 0, nil, &size, &devices)
        return devices
    }

    private static let eqMacSuffix = " (eqMac)"

    private static func isEqMac(_ dev: AudioDeviceID) -> Bool {
        deviceUID(dev).hasPrefix("EQM") || deviceName(dev).hasSuffix(eqMacSuffix)
    }

    private static func aggregateDevice() -> AudioDeviceID? {
        allDevices().first { deviceUID($0) == aggUID }
    }

    private static func aggregateMainSubUID(_ agg: AudioDeviceID) -> String {
        stringProp(agg, kAudioAggregateDevicePropertyMainSubDevice)
    }

    private static func currentOutput() -> AudioDeviceID {
        var dev: AudioDeviceID = 0
        var size = UInt32(MemoryLayout<AudioDeviceID>.size)
        AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &outAddr, 0, nil, &size, &dev)
        return dev
    }

    private static func setOutput(_ dev: AudioDeviceID) {
        var d = dev
        AudioObjectSetPropertyData(AudioObjectID(kAudioObjectSystemObject), &outAddr, 0, nil,
                                   UInt32(MemoryLayout<AudioDeviceID>.size), &d)
    }

    private static func nominalRate(_ dev: AudioDeviceID) -> Double {
        var addr = AudioObjectPropertyAddress(
            mSelector: kAudioDevicePropertyNominalSampleRate,
            mScope: kAudioObjectPropertyScopeGlobal,
            mElement: kAudioObjectPropertyElementMain)
        var r: Double = 0
        var size = UInt32(MemoryLayout<Double>.size)
        AudioObjectGetPropertyData(dev, &addr, 0, nil, &size, &r)
        return r
    }

    private static func setNominalRate(_ dev: AudioDeviceID, _ r: Double) {
        var addr = AudioObjectPropertyAddress(
            mSelector: kAudioDevicePropertyNominalSampleRate,
            mScope: kAudioObjectPropertyScopeGlobal,
            mElement: kAudioObjectPropertyElementMain)
        var v = r
        AudioObjectSetPropertyData(dev, &addr, 0, nil, UInt32(MemoryLayout<Double>.size), &v)
    }

    private static func destroyAggregate() {
        for dev in allDevices() where deviceUID(dev) == aggUID {
            AudioHardwareDestroyAggregateDevice(dev)
        }
    }

    static func ensure(log: @escaping (String) -> Void) {
        logFn = log
        apply(initial: true)
        listen()
    }

    private static func apply(initial: Bool) {
        guard !stopping else { return }
        guard let bh = InputSwitcher.findDevice(named: "BlackHole") else {
            if initial { logFn("output: sem BlackHole, pulando auto-setup") }
            return
        }
        var cur = currentOutput()
        var curName = deviceName(cur)
        // já estamos numa saída que inclui o BlackHole? não mexe
        if deviceUID(cur) == aggUID || curName.contains("Noctowave") {
            if initial { logFn("output: ja em \(curName)") }
            return
        }
        // eqMac ligado: a saída padrão é o device virtual dele, chamado
        // "<saída real> (eqMac)". Nunca embrulhar esse device (ele se recria a cada
        // troca e o agregado perde o main → loop). Em vez disso, embrulha a saída
        // real e deixa o eqMac adotar o agregado: apps → eqMac → Visia (real + BH).
        if isEqMac(cur) {
            let target = String(curName.dropLast(eqMacSuffix.count))
            if target == "Visia (som + visual)", aggregateDevice() != nil {
                if initial { logFn("output: eqMac ja tocando no Visia") }
                return
            }
            guard let real = allDevices().first(where: {
                deviceName($0) == target && !isEqMac($0) && deviceUID($0) != aggUID
            }) else {
                logFn("output: eqMac em '\(target)', nao achei a saida real")
                return
            }
            cur = real
            curName = target
        }
        // BlackHole puro como saída não tem como virar main de agregado com ele mesmo
        guard cur != bh, cur != 0 else { return }
        savedOutput = cur
        // derruba agregado antigo antes de mexer no rate: enquanto ele existe,
        // o BlackHole é sub-device dele e o rate pode voltar pro antigo
        destroyAggregate()
        // alinha sample rate do BlackHole com a saída real (senão captura picotada)
        let rate = nominalRate(cur)
        setNominalRate(bh, rate)
        let desc: [String: Any] = [
            kAudioAggregateDeviceNameKey as String: "Visia (som + visual)",
            kAudioAggregateDeviceUIDKey as String: aggUID,
            kAudioAggregateDeviceIsStackedKey as String: 1,
            kAudioAggregateDeviceMainSubDeviceKey as String: deviceUID(cur),
            kAudioAggregateDeviceSubDeviceListKey as String: [
                [kAudioSubDeviceUIDKey as String: deviceUID(cur),
                 kAudioSubDeviceDriftCompensationKey as String: 0],
                [kAudioSubDeviceUIDKey as String: deviceUID(bh),
                 kAudioSubDeviceDriftCompensationKey as String: 1],
            ],
        ]
        var aggID: AudioDeviceID = 0
        let status = AudioHardwareCreateAggregateDevice(desc as CFDictionary, &aggID)
        guard status == noErr else {
            logFn("output: erro criando agregado \(status)")
            return
        }
        usleep(600_000)
        setOutput(aggID)
        logFn("output: \(curName) @\(Int(rate)) -> Visia (som + visual) @\(Int(nominalRate(aggID))) bh=\(Int(nominalRate(bh)))")
        if lastRate != 0, lastRate != rate { onRateChanged?(rate) }
        lastRate = rate
    }

    private static func schedule(_ work: @escaping () -> Void) {
        pending?.cancel()
        let item = DispatchWorkItem(block: work)
        pending = item
        // troca de saída dispara várias notificações seguidas; espera assentar
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5, execute: item)
    }

    private static func listen() {
        AudioObjectAddPropertyListenerBlock(AudioObjectID(kAudioObjectSystemObject), &outAddr, DispatchQueue.main) { _, _ in
            schedule { apply(initial: false) }
        }
        // Bluetooth desligou enquanto era o main do agregado: destrói o agregado e
        // deixa o CoreAudio escolher a nova saída padrão; o listener acima refaz.
        AudioObjectAddPropertyListenerBlock(AudioObjectID(kAudioObjectSystemObject), &devicesAddr, DispatchQueue.main) { _, _ in
            schedule {
                // com eqMac a saída padrão é o eqMac, não o agregado; checa igual
                guard !stopping, let agg = aggregateDevice() else { return }
                let cur = currentOutput()
                guard cur == agg || isEqMac(cur) else { return }
                let mainUID = aggregateMainSubUID(agg)
                let stillThere = allDevices().contains { deviceUID($0) == mainUID }
                if !stillThere {
                    logFn("output: \(mainUID) sumiu, refazendo")
                    destroyAggregate()
                }
            }
        }
    }

    static func restore() {
        stopping = true
        pending?.cancel()
        guard savedOutput != 0 else { return }
        // só volta se a pessoa não trocou de saída por fora
        let cur = currentOutput()
        if deviceUID(cur) == aggUID {
            setOutput(savedOutput)
        } else if isEqMac(cur), deviceName(cur).hasPrefix("Visia (som + visual)") {
            // eqMac tocando no agregado: aponta ele pra saída real antes de destruir
            setOutput(savedOutput)
            usleep(800_000)
        }
        destroyAggregate()
    }
}

// MARK: - WebView arrastável (clique-arrasto em qualquer ponto move a janela)

final class DraggableWebView: WKWebView {
    override var mouseDownCanMoveWindow: Bool { true }

    override func mouseDown(with event: NSEvent) {
        window?.performDrag(with: event)
        super.mouseDown(with: event)
    }
}

// MARK: - App

final class AppDelegate: NSObject, NSApplicationDelegate, WKUIDelegate, WKScriptMessageHandler {
    var window: NSWindow!
    var webView: WKWebView!
    var statusItem: NSStatusItem!
    let logPath: String = {
        let dir = NSString(string: "~/Library/Logs").expandingTildeInPath
        try? FileManager.default.createDirectory(atPath: dir, withIntermediateDirectories: true)
        return (dir as NSString).appendingPathComponent("Visia.log")
    }()

    func log(_ msg: String) {
        let line = "\(msg)\n"
        if let h = FileHandle(forWritingAtPath: logPath) {
            h.seekToEndOfFile()
            h.write(line.data(using: .utf8)!)
            h.closeFile()
        } else {
            try? line.write(toFile: logPath, atomically: true, encoding: .utf8)
        }
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        try? "-- boot \(Date()) --\n".write(toFile: logPath, atomically: true, encoding: .utf8)

        // antes do webview carregar: saída "Visia" automática + input = BlackHole
        OutputSetup.ensure(log: { [weak self] in self?.log($0) })
        InputSwitcher.useBlackHole()

        let rect = NSRect(x: 0, y: 0, width: 1200, height: 720)
        window = NSWindow(contentRect: rect,
                          styleMask: [.titled, .closable, .resizable, .miniaturizable, .fullSizeContentView],
                          backing: .buffered, defer: false)
        window.title = "visia"
        window.titlebarAppearsTransparent = true
        window.appearance = NSAppearance(named: .darkAqua)
        window.backgroundColor = NSColor(red: 0.016, green: 0.024, blue: 0.04, alpha: 1)

        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name: "log")
        // imagens do tarô: as que vêm no app + as que a pessoa puser em
        // ~/Library/Application Support/Visia/images
        let userImgDir = NSString(string: "~/Library/Application Support/Visia/images").expandingTildeInPath
        try? FileManager.default.createDirectory(atPath: userImgDir, withIntermediateDirectories: true)
        let bundleImgDir = Bundle.main.resourceURL?.appendingPathComponent("web/images").path ?? ""
        let exts: Set<String> = ["jpg", "jpeg", "png", "webp", "gif"]
        var urls: [String] = []
        for dir in [bundleImgDir, userImgDir] where !dir.isEmpty {
            let names = ((try? FileManager.default.contentsOfDirectory(atPath: dir)) ?? [])
                .filter { exts.contains(($0 as NSString).pathExtension.lowercased()) }
                .sorted()
            urls += names.map { URL(fileURLWithPath: dir).appendingPathComponent($0).absoluteString }
        }
        let imgDir = "\(bundleImgDir) + \(userImgDir)"
        let json = (try? JSONSerialization.data(withJSONObject: urls)).flatMap { String(data: $0, encoding: .utf8) } ?? "[]"
        config.userContentController.addUserScript(WKUserScript(
            source: "window.VISIA_IMAGES = \(json);",
            injectionTime: .atDocumentStart, forMainFrameOnly: true))
        log("colagem: \(urls.count) imagens em \(imgDir)")
        // módulos ES via file:// dentro do bundle
        config.preferences.setValue(true, forKey: "allowFileAccessFromFileURLs")
        config.setValue(true, forKey: "allowUniversalAccessFromFileURLs")
        webView = DraggableWebView(frame: rect, configuration: config)
        webView.uiDelegate = self
        webView.setValue(false, forKey: "drawsBackground")
        window.contentView = webView
        OutputSetup.onRateChanged = { [weak self] rate in
            self?.log("output: rate mudou pra \(Int(rate)), recarregando captura")
            self?.webView.reload()
        }

        guard let res = Bundle.main.resourceURL else { return }
        let webDir = res.appendingPathComponent("web")
        webView.loadFileURL(webDir.appendingPathComponent("index.html"), allowingReadAccessTo: URL(fileURLWithPath: "/"))

        window.center()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)

        // F/Q nativos; resto (1-5, M, G) o JS resolve
        NSEvent.addLocalMonitorForEvents(matching: .keyDown) { [weak self] event in
            guard let self else { return event }
            guard let ch = event.charactersIgnoringModifiers?.lowercased() else { return event }
            switch ch {
            case "f": self.window.toggleFullScreen(nil); return nil
            case "q": NSApp.terminate(nil); return nil
            default:
                // qualquer outra tecla simples vai pro JS (e some o beep do sistema);
                // atalhos com ⌘ seguem pro sistema
                guard !event.modifierFlags.contains(.command), ch.count == 1,
                      let u = ch.unicodeScalars.first, u.value > 32, u.value < 127 else { return event }
                let safe = (ch == "'" || ch == "\\") ? "\\" + ch : ch
                self.webView.evaluateJavaScript("window.pressKey && window.pressKey('\(safe)')")
                return nil
            }
        }

        AVCaptureDevice.requestAccess(for: .audio) { [weak self] granted in
            self?.log("mic granted=\(granted)")
        }

        setupStatusItem()
    }

    // MARK: barra de menu

    private func makeMenuIcon() -> NSImage {
        let img = NSImage(size: NSSize(width: 18, height: 18), flipped: false) { rect in
            guard let ctx = NSGraphicsContext.current?.cgContext else { return false }
            let c = CGPoint(x: rect.midX, y: rect.midY)
            let path = CGMutablePath()
            let n = 240
            for i in 0...n {
                let t = CGFloat(i) / CGFloat(n) * 2 * .pi
                let x = c.x + sin(3 * t + .pi / 2) * 7.5
                let y = c.y + sin(2 * t) * 5
                i == 0 ? path.move(to: CGPoint(x: x, y: y)) : path.addLine(to: CGPoint(x: x, y: y))
            }
            ctx.setStrokeColor(NSColor.black.cgColor)
            ctx.setLineWidth(1.3)
            ctx.setLineJoin(.round)
            ctx.addPath(path)
            ctx.strokePath()
            return true
        }
        img.isTemplate = true // adapta claro/escuro sozinho
        return img
    }

    @objc func showWindow() {
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    @objc func menuMode(_ sender: NSMenuItem) {
        webView.evaluateJavaScript("window.setMode(\(sender.tag))")
        showWindow()
    }

    @objc func menuCycleColors() { webView.evaluateJavaScript("window.cyclePalette()") }
    @objc func menuToggleGlitch() { webView.evaluateJavaScript("window.toggleGlitch()") }

    func setupStatusItem() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        statusItem.button?.image = makeMenuIcon()

        let menu = NSMenu()
        menu.addItem({ let i = NSMenuItem(title: "Mostrar Visia", action: #selector(showWindow), keyEquivalent: ""); i.target = self; return i }())
        menu.addItem(.separator())

        let modesItem = NSMenuItem(title: "Visual", action: nil, keyEquivalent: "")
        let modesMenu = NSMenu(title: "Visual")
        let names = ["nebulosa", "portal", "goa", "yantra", "kolam", "tarô", "tecido", "lótus", "hórus", "cosmos", "cromo", "sigilo", "mahal", "kali", "om", "mata", "buda", "catedral", "devi", "tribal", "irezumi", "fera", "surreal"]
        for (idx, name) in names.enumerated() {
            let item = NSMenuItem(title: name, action: #selector(menuMode(_:)), keyEquivalent: "")
            item.tag = idx
            item.target = self
            modesMenu.addItem(item)
        }
        modesItem.submenu = modesMenu
        menu.addItem(modesItem)

        menu.addItem({ let i = NSMenuItem(title: "Trocar cores", action: #selector(menuCycleColors), keyEquivalent: ""); i.target = self; return i }())
        menu.addItem({ let i = NSMenuItem(title: "Glitch liga/desliga", action: #selector(menuToggleGlitch), keyEquivalent: ""); i.target = self; return i }())
        menu.addItem(.separator())
        menu.addItem(NSMenuItem(title: "Sair do Visia", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
        statusItem.menu = menu
    }

    // WKWebView pede captura → concede (o TCC do app já cobre)
    func webView(_ webView: WKWebView,
                 requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo,
                 type: WKMediaCaptureType,
                 decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(.grant)
    }

    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage) {
        log("js: \(message.body)")
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func applicationWillTerminate(_ notification: Notification) {
        InputSwitcher.restore()
        OutputSetup.restore()
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.regular)
let delegate = AppDelegate()
app.delegate = delegate
app.run()
