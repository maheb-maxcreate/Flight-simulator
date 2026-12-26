import UIKit
import WebKit

@main
final class FlightTest: UIResponder, UIApplicationDelegate, WKNavigationDelegate {
    var window: UIWindow?
    let view = WKWebView()
    let folder = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    var attempt = 0
    var started = false
    var retries = 0
    let version = CommandLine.arguments.last!
    func application(_ app: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let root = UIViewController()
        root.view = view
        view.navigationDelegate = self
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.rootViewController = root
        window?.makeKeyAndVisible()
        loadSite()
        return true
    }
    func save(_ data: String, _ file: String) {
        try? data.write(to: folder.appendingPathComponent(file), atomically: true, encoding: .utf8)
    }
    func loadSite() {
        attempt += 1
        let url = URL(string: "https://maheb-maxcreate.github.io/Flight-simulator/?flightcheck=JFK-BOS&build=\(version)&try=\(Date().timeIntervalSince1970)")!
        view.load(URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData))
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        save("WebKit process terminated", "error")
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        save(error.localizedDescription, "error")
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        poll()
    }
    func poll() {
        view.evaluateJavaScript("""
        (() => {
          const text=id=>document.getElementById(id)?.innerText||''
          const visible=id=>!!document.getElementById(id)?.getClientRects().length
          const ready=document.querySelector('.brand small')?.textContent.includes('\(version)')
          const report=text('checkStats')
          return [ready?'ready':'old',visible('packRetry')?'retry':'',document.querySelector('#check.finished')?'finished':'',
          innerWidth+'x'+innerHeight+' @'+devicePixelRatio+' '+document.querySelector('.brand small')?.textContent,
          visible('packPanel')?text('packTitle')+' '+text('packDetail'):report||text('photoWait'),
          String(document.querySelectorAll('#shots button canvas').length)]
        })()
        """) { value, error in
            guard let v = value as? [String] else {
                self.save(error?.localizedDescription ?? "Missing telemetry", "error")
                return
            }
            let status = v.joined(separator: " ")
            self.save(status, "status")
            if v[0] == "old" {
                if self.attempt >= 12 { self.save(status, "error"); return }
                DispatchQueue.main.asyncAfter(deadline: .now()+12) { self.loadSite() }
                return
            }
            if v[2] == "finished" { self.save(status, "result"); return }
            if v[1] == "retry" {
                if self.retries >= 2 { self.save(status, "error"); return }
                self.retries += 1
                self.view.evaluateJavaScript("document.getElementById('packRetry').click()")
            }
            DispatchQueue.main.asyncAfter(deadline: .now()+4) { self.poll() }
        }
    }
}
