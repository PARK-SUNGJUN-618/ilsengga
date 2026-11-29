import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.window.ComposeViewport
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalFontFamilyResolver
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.font.FontFamily
import org.jetbrains.compose.resources.ExperimentalResourceApi
import org.jetbrains.compose.resources.preloadFont
import ilsengga.preview.resources.Res
import ilsengga.preview.resources.noto_cjk
import ilsengga.preview.resources.noto_emoji

@OptIn(ExperimentalComposeUiApi::class, ExperimentalResourceApi::class, ExperimentalTextApi::class)
fun main() {
    val state = PreviewState()
    connectPreview(state)
    ComposeViewport {
        // Font() may initially return a placeholder. Wait for real font bytes instead.
        val cjk by preloadFont(Res.font.noto_cjk)
        val emoji by preloadFont(Res.font.noto_emoji)
        val textFont = cjk ?: return@ComposeViewport
        val emojiFont = emoji ?: return@ComposeViewport
        val family = remember(textFont) { FontFamily(textFont) }
        val resolver = LocalFontFamilyResolver.current
        var fontsReady by remember { mutableStateOf(false) }
        LaunchedEffect(resolver, textFont, emojiFont) {
            resolver.preload(FontFamily(emojiFont))
            resolver.preload(family)
            fontsReady = true
        }
        if (fontsReady) {
            ButtonPreview(state.options, family)
            LaunchedEffect(Unit) {
                withFrameNanos { }
                previewReady()
            }
        }
    }
}
