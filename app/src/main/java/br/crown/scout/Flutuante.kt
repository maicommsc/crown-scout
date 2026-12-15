package br.crown.scout

import android.app.*
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.IBinder
import android.view.*
import android.webkit.WebView
import android.widget.*

class Flutuante : Service() {
    private var raiz: FrameLayout? = null
    private var web: WebView? = null
    override fun onBind(i: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel("scout", "Janela flutuante", NotificationManager.IMPORTANCE_LOW))
        startForeground(1, Notification.Builder(this, "scout")
            .setContentTitle("Crown Scout aberto").setSmallIcon(R.drawable.ic_launcher).build())

        val wm = getSystemService(WINDOW_SERVICE) as WindowManager
        val larg = (resources.displayMetrics.widthPixels * 0.94).toInt()
        val alt = (resources.displayMetrics.heightPixels * 0.72).toInt()
        val foco = WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
        val p = WindowManager.LayoutParams(larg, alt,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, foco, PixelFormat.TRANSLUCENT)
        p.gravity = Gravity.TOP or Gravity.START
        p.x = 20; p.y = 120

        val root = FrameLayout(this)
        val caixa = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        val barra = LinearLayout(this).apply { setBackgroundColor(Color.parseColor("#1D3D31")) }
        fun item(t: String) = TextView(this).apply {
            text = t; textSize = 18f; setTextColor(Color.WHITE); setPadding(30, 22, 30, 22)
        }
        val titulo = item("⠿ Crown Scout")
        val menor = item("—")
        val fechar = item("✕")
        val bolha = item("👑").apply {
            textSize = 30f; gravity = Gravity.CENTER; visibility = View.GONE
            setBackgroundColor(Color.parseColor("#FFD23F"))
        }
        barra.addView(titulo, LinearLayout.LayoutParams(0, -2, 1f))
        barra.addView(menor); barra.addView(fechar)
        val jogo = criarJogo(this)
        web = jogo
        caixa.addView(barra)
        caixa.addView(jogo, LinearLayout.LayoutParams(-1, 0, 1f))
        root.addView(caixa, FrameLayout.LayoutParams(-1, -1))
        root.addView(bolha, FrameLayout.LayoutParams(150, 150))

        fun minimizar(sim: Boolean) {
            caixa.visibility = if (sim) View.GONE else View.VISIBLE
            bolha.visibility = if (sim) View.VISIBLE else View.GONE
            p.width = if (sim) 150 else larg
            p.height = if (sim) 150 else alt
            p.flags = if (sim) WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE else foco
            wm.updateViewLayout(root, p)
        }
        fun arrastar(v: View, toque: () -> Unit) {
            var x = 0f; var y = 0f; var px = 0; var py = 0
            v.setOnTouchListener { _, e ->
                if (e.action == MotionEvent.ACTION_DOWN) { x = e.rawX; y = e.rawY; px = p.x; py = p.y }
                if (e.action == MotionEvent.ACTION_MOVE) {
                    p.x = px + (e.rawX - x).toInt(); p.y = py + (e.rawY - y).toInt()
                    wm.updateViewLayout(root, p)
                }
                if (e.action == MotionEvent.ACTION_UP &&
                    Math.abs(e.rawX - x) < 12 && Math.abs(e.rawY - y) < 12) toque()
                true
            }
        }
        arrastar(titulo) {}
        arrastar(bolha) { minimizar(false) }
        menor.setOnClickListener { minimizar(true) }
        fechar.setOnClickListener { stopSelf() }
        wm.addView(root, p)
        raiz = root
    }

    override fun onDestroy() {
        raiz?.let { (getSystemService(WINDOW_SERVICE) as WindowManager).removeView(it) }
        web?.destroy()
        super.onDestroy()
    }
}
