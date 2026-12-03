@file:OptIn(kotlin.js.ExperimentalWasmJsInterop::class)

private fun attachTransport(onOptions: (JsAny) -> Unit): Unit =
    js("window.ilsenggaPreview.attach(onOptions)")

private fun field(o: JsAny, key: String): String? =
    js("Object.hasOwn(o, key) ? String(o[key]) : null")

fun previewReady(): Unit = js("window.ilsenggaPreview.ready()")

fun connectPreview(state: PreviewState) {
    attachTransport { o ->
        fun read(key: String) = field(o, key)
        state.options = ButtonOptions(
            text = read("text")!!,
            enabled = read("enabled").toBoolean(),
            theme = read("theme")!!,
            variant = read("variant") ?: "Button",
            flat = read("flat").toBoolean(),
            border = read("border"), leading = read("leading"), trailing = read("trailing"),
            weight = read("weight")?.toInt(),
            width = read("width")?.toInt(),
            height = read("height")?.toInt(),
            radius = read("radius")?.toInt(),
            fontSize = read("fontSize")?.toInt(),
            horizontal = read("horizontal")?.toInt(),
            vertical = read("vertical")?.toInt(),
            borderWidth = read("borderWidth")?.toInt(),
            elevation = read("elevation")?.toInt(),
            spacing = read("spacing")?.toInt(),
            iconSize = read("iconSize")?.toInt(),
            containerColor = read("containerColor")?.removePrefix("#")?.toLong(16),
            contentColor = read("contentColor")?.removePrefix("#")?.toLong(16),
            disabledContainerColor = read("disabledContainerColor")?.removePrefix("#")?.toLong(16),
            disabledContentColor = read("disabledContentColor")?.removePrefix("#")?.toLong(16),
            borderColor = read("borderColor")?.removePrefix("#")?.toLong(16),
            iconColor = read("iconColor")?.removePrefix("#")?.toLong(16),
        )
    }
}
