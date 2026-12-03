import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.window.ComposeViewport
import androidx.compose.runtime.*

@OptIn(ExperimentalComposeUiApi::class)
fun main() {
    val state = PreviewState()
    connectPreview(state)
    ComposeViewport {
        PreviewRenderer(state.options)
        LaunchedEffect(Unit) {
            withFrameNanos { }
            previewReady()
        }
    }
}
