import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp

data class ButtonOptions(
    val text: String = "안녕하세요 · こんにちは 👋",
    val enabled: Boolean = true,
    val theme: String = "light",
)

class PreviewState {
    var options by mutableStateOf(ButtonOptions())
}

@Composable
fun ButtonPreview(options: ButtonOptions, family: FontFamily) {
    MaterialTheme(colorScheme = if (options.theme == "dark") darkColorScheme() else lightColorScheme()) {
        Surface(Modifier.fillMaxSize()) {
            Box(Modifier.fillMaxSize().padding(24.dp), contentAlignment = Alignment.Center) {
                Button(onClick = {}, enabled = options.enabled) {
                    Text(options.text, fontFamily = family)
                }
            }
        }
    }
}
