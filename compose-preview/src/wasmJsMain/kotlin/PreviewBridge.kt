@file:OptIn(kotlin.js.ExperimentalWasmJsInterop::class)

private fun attachTransport(onOptions: (String, Boolean, String) -> Unit): Unit =
    js("window.ilsenggaPreview.attach(onOptions)")

fun previewReady(): Unit = js("window.ilsenggaPreview.ready()")

fun connectPreview(state: PreviewState) {
    attachTransport { text, enabled, theme ->
        require(text.length <= 120)
        require(theme == "light" || theme == "dark")
        state.options = ButtonOptions(text, enabled, theme)
    }
}
