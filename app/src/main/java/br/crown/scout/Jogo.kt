package br.crown.scout

import android.app.Activity
import android.content.Context
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Bundle
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.Text
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import org.json.JSONObject

class PonteOcr(private val web: WebView) {
    private val reconhecedor = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)

    @JavascriptInterface
    fun ler(b64: String) {
        val bytes = Base64.decode(b64, Base64.DEFAULT)
        val bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return
        reconhecedor.process(InputImage.fromBitmap(bmp, 0))
            .addOnSuccessListener { r ->
                val linhas = r.textBlocks.flatMap { it.lines }
                    .filter { it.boundingBox != null }
                    .sortedBy { it.boundingBox!!.top }
                val rows = mutableListOf<MutableList<Text.Line>>()
                for (l in linhas) {
                    val b = l.boundingBox!!
                    val ult = rows.lastOrNull()?.first()?.boundingBox
                    if (ult != null && Math.abs(b.centerY() - ult.centerY()) < b.height() * 0.6) rows.last().add(l)
                    else rows.add(mutableListOf(l))
                }
                val txt = rows.joinToString("\n") { row ->
                    row.sortedBy { it.boundingBox!!.left }.joinToString(" ") { it.text }
                }
                web.post { web.evaluateJavascript("window.__scoutOcrOk(" + JSONObject.quote(txt) + ")", null) }
            }
            .addOnFailureListener { e ->
                web.post { Toast.makeText(web.context, "OCR falhou: " + e.message, Toast.LENGTH_LONG).show() }
            }
    }

    @JavascriptInterface
    fun erro(m: String) {
        web.post { Toast.makeText(web.context, "OCR: " + m, Toast.LENGTH_LONG).show() }
    }
}

fun criarJogo(c: Context) = WebView(c).apply {
    settings.javaScriptEnabled = true
    settings.domStorageEnabled = true
    addJavascriptInterface(PonteOcr(this), "ScoutOCR")
    webViewClient = object : WebViewClient() {
        override fun onPageFinished(view: WebView, url: String) {
            if (Uri.parse(url).host?.removePrefix("www.") == "crownleague.online") {
                view.evaluateJavascript(c.assets.open("calc.js").bufferedReader().readText(), null)
                view.evaluateJavascript(c.assets.open("ocr.js").bufferedReader().readText(), null)
            }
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
