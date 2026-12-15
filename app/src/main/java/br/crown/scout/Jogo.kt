package br.crown.scout

import android.app.Activity
import android.content.Context
import android.net.Uri
import android.os.Bundle
import android.webkit.WebView
import android.webkit.WebViewClient

fun criarJogo(c: Context) = WebView(c).apply {
    settings.javaScriptEnabled = true
    settings.domStorageEnabled = true
    webViewClient = object : WebViewClient() {
        override fun onPageFinished(view: WebView, url: String) {
            if (Uri.parse(url).host?.removePrefix("www.") == "crownleague.online")
                view.evaluateJavascript(c.assets.open("calc.js").bufferedReader().readText(), null)
        }
    }
    loadUrl("https://crownleague.online/app")
}

class Jogo : Activity() {
    private lateinit var web: WebView
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        web = criarJogo(this)
        setContentView(web)
    }
    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (web.canGoBack()) web.goBack() else super.onBackPressed()
    }
}
