package br.crown.scout

import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.widget.*

class MainActivity : Activity() {
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        val tela = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setPadding(60, 60, 60, 60)
            setBackgroundColor(Color.parseColor("#10231C"))
        }
        fun texto(t: String, tam: Float) = tela.addView(TextView(this).apply {
            text = t; textSize = tam; gravity = Gravity.CENTER
            setTextColor(Color.WHITE); setPadding(0, 20, 0, 20)
        })
        fun botao(t: String, acao: () -> Unit) = tela.addView(Button(this).apply {
            text = t; isAllCaps = false; textSize = 17f
            setOnClickListener { acao() }
        }, LinearLayout.LayoutParams(-1, -2).apply { topMargin = 24 })

        tela.addView(ImageView(this).apply { setImageResource(R.drawable.ic_launcher) },
            LinearLayout.LayoutParams(260, 260))
        texto("Crown Scout", 28f)
        texto("Jogue e compare seus atletas", 15f)
        botao("Jogar em tela cheia") {
            stopService(Intent(this, Flutuante::class.java))
            startActivity(Intent(this, Jogo::class.java))
        }
        botao("Jogar em janela flutuante") {
            if (!Settings.canDrawOverlays(this)) {
                Toast.makeText(this, "Ative a permissão e volte aqui", Toast.LENGTH_LONG).show()
                startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName")))
            } else {
                startForegroundService(Intent(this, Flutuante::class.java))
                moveTaskToBack(true)
            }
        }
        texto("1. Abra a ficha do atleta\n2. Toque em Calcular\n3. Salve e compare", 14f)
        setContentView(tela)
    }
}
