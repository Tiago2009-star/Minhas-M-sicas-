package pt.minhasmusicas.app

import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.WebViewAssetLoader

class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var busca: WebView
    private lateinit var painel: LinearLayout
    private var limparHistorico = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // O domínio é o ID da app: é assim que o YouTube identifica quem usa o leitor.
        val loader = WebViewAssetLoader.Builder()
            .setDomain(packageName)
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        web = WebView(this)
        web.keepScreenOn = true // com o ecrã desligado a música para
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.mediaPlaybackRequiresUserGesture = false
        web.webChromeClient = WebChromeClient() // necessário para confirm() e prompt()
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                loader.shouldInterceptRequest(request.url)

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (!request.isForMainFrame) return false
                if (request.url.host == packageName) {
                    when (request.url.path) {
                        "/procurar" -> abrirBusca(request.url.getQueryParameter("q").orEmpty())
                        "/dormir" -> view.keepScreenOn = false
                        "/acordar" -> view.keepScreenOn = true
                        else -> return false
                    }
                    return true
                }
                // Ligações externas abrem no navegador, não dentro da app.
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, request.url))
                } catch (_: ActivityNotFoundException) {
                }
                return true
            }
        }
        criarBusca()
        val raiz = FrameLayout(this)
        raiz.fitsSystemWindows = true
        raiz.addView(web)
        raiz.addView(painel)
        setContentView(raiz)
        web.loadUrl("https://$packageName/assets/index.html")
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun criarBusca() {
        busca = WebView(this)
        busca.settings.javaScriptEnabled = true
        busca.settings.domStorageEnabled = true
        busca.webViewClient = object : WebViewClient() {
            // Impede que a página tente abrir a app do YouTube.
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
                request.url.scheme != "https"

            override fun doUpdateVisitedHistory(view: WebView, url: String, isReload: Boolean) {
                escolher(Uri.parse(url))
            }

            override fun onPageFinished(view: WebView, url: String) {
                if (limparHistorico) {
                    limparHistorico = false
                    view.clearHistory()
                }
            }
        }
        val fechar = Button(this)
        fechar.text = "✕ Fechar pesquisa"
        fechar.setOnClickListener { fecharBusca() }
        painel = LinearLayout(this)
        painel.orientation = LinearLayout.VERTICAL
        painel.visibility = View.GONE
        painel.addView(fechar, LinearLayout.LayoutParams(-1, -2))
        painel.addView(busca, LinearLayout.LayoutParams(-1, 0, 1f))
    }

    private fun abrirBusca(texto: String) {
        web.evaluateJavascript("window.pausar && window.pausar()", null)
        painel.visibility = View.VISIBLE
        busca.onResume()
        limparHistorico = true
        busca.loadUrl("https://m.youtube.com/results?search_query=" + Uri.encode(texto))
    }

    private fun fecharBusca() {
        painel.visibility = View.GONE
        busca.loadUrl("about:blank")
    }

    private fun escolher(url: Uri) {
        if (painel.visibility != View.VISIBLE) return
        val partes = url.pathSegments
        val id = when (partes.firstOrNull()) {
            "watch" -> url.getQueryParameter("v")
            "shorts" -> partes.getOrNull(1)
            else -> null
        } ?: return
        if (!Regex("[A-Za-z0-9_-]{11}").matches(id)) return
        fecharBusca()
        web.evaluateJavascript("window.adicionar('$id')", null)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        when {
            painel.visibility != View.VISIBLE -> super.onBackPressed()
            busca.canGoBack() -> busca.goBack()
            else -> fecharBusca()
        }
    }

    override fun onPause() {
        web.evaluateJavascript("window.pausar && window.pausar()", null)
        web.onPause()
        busca.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        web.onResume()
        busca.onResume()
    }

    override fun onDestroy() {
        web.destroy()
        busca.destroy()
        super.onDestroy()
    }
}
