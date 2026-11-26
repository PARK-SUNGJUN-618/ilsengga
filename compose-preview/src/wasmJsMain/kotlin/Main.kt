import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.window.ComposeViewport

@OptIn(ExperimentalComposeUiApi::class)
fun main() {
    val state = PreviewState()
    connectPreview(state)
    ComposeViewport { ButtonPreview(state.options, ::previewReady) }
}
