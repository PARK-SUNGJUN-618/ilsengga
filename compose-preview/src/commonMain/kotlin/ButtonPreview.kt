import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.*

data class ButtonOptions(
    val text: String = "Button", val enabled: Boolean = true, val theme: String = "light",
    val variant: String = "Button", val flat: Boolean = false,
    val border: String? = null, val leading: String? = null, val trailing: String? = null,
    val weight: Int? = null,
    val width: Int? = null,
    val height: Int? = null,
    val radius: Int? = null,
    val fontSize: Int? = null,
    val horizontal: Int? = null,
    val vertical: Int? = null,
    val borderWidth: Int? = null,
    val elevation: Int? = null,
    val spacing: Int? = null,
    val iconSize: Int? = null,
    val containerColor: Long? = null,
    val contentColor: Long? = null,
    val disabledContainerColor: Long? = null,
    val disabledContentColor: Long? = null,
    val borderColor: Long? = null,
    val iconColor: Long? = null,
)

class PreviewState {
    var options by mutableStateOf(ButtonOptions())
}

@Composable
fun PreviewRenderer(options: ButtonOptions) {
    MaterialTheme(colorScheme = if (options.theme == "dark") darkColorScheme() else lightColorScheme()) {
        Surface(Modifier.fillMaxSize()) {
            Box(Modifier.fillMaxSize().padding(12.dp), contentAlignment = Alignment.Center) {
                ButtonPreview(options)
            }
        }
    }
}

@Composable
private fun ButtonPreview(o: ButtonOptions) {
    var modifier: Modifier = Modifier
    o.width?.let { modifier = modifier.width(it.dp) }
    o.height?.let { modifier = modifier.height(it.dp) }
    val defaults = if (o.variant == "TextButton") ButtonDefaults.TextButtonContentPadding else ButtonDefaults.ContentPadding
    val padding = PaddingValues(
        horizontal = o.horizontal?.dp ?: defaults.calculateLeftPadding(LayoutDirection.Ltr),
        vertical = o.vertical?.dp ?: defaults.calculateTopPadding()
    )
    val stroke = when (o.border) {
        "custom" -> BorderStroke(o.borderWidth!!.dp, Color(o.borderColor!!))
        "none" -> null
        else -> if (o.variant == "OutlinedButton") ButtonDefaults.outlinedButtonBorder(o.enabled) else null
    }
    val content: @Composable RowScope.() -> Unit = {
        val size = o.iconSize?.dp ?: ButtonDefaults.IconSize
        val gap = o.spacing?.dp ?: ButtonDefaults.IconSpacing
        val tint = o.iconColor?.let { Color(it) } ?: LocalContentColor.current
        o.leading?.let { ButtonGlyph(it, size, tint); Spacer(Modifier.width(gap)) }
        Text(o.text, fontSize = o.fontSize?.sp ?: TextUnit.Unspecified, fontWeight = o.weight?.let { FontWeight(it) })
        o.trailing?.let { Spacer(Modifier.width(gap)); ButtonGlyph(it, size, tint) }
    }
    val colors = when (o.variant) {
        "OutlinedButton" -> ButtonDefaults.outlinedButtonColors()
        "TextButton" -> ButtonDefaults.textButtonColors()
        "FilledTonalButton" -> ButtonDefaults.filledTonalButtonColors()
        "ElevatedButton" -> ButtonDefaults.elevatedButtonColors()
        else -> ButtonDefaults.buttonColors()
    }.copy(
        containerColor = o.containerColor?.let { Color(it) } ?: Color.Unspecified,
        contentColor = o.contentColor?.let { Color(it) } ?: Color.Unspecified,
        disabledContainerColor = o.disabledContainerColor?.let { Color(it) } ?: Color.Unspecified,
        disabledContentColor = o.disabledContentColor?.let { Color(it) } ?: Color.Unspecified,
    )
    val elevation = when {
        o.flat -> null
        o.variant == "ElevatedButton" -> o.elevation?.let { ButtonDefaults.elevatedButtonElevation(defaultElevation = it.dp) } ?: ButtonDefaults.elevatedButtonElevation()
        o.variant == "FilledTonalButton" -> o.elevation?.let { ButtonDefaults.filledTonalButtonElevation(defaultElevation = it.dp) } ?: ButtonDefaults.filledTonalButtonElevation()
        o.elevation != null -> ButtonDefaults.buttonElevation(defaultElevation = o.elevation.dp)
        o.variant == "Button" -> ButtonDefaults.buttonElevation()
        else -> null
    }
    val shape = o.radius?.let { RoundedCornerShape(it.dp) } ?: when (o.variant) {
        "TextButton" -> ButtonDefaults.textShape
        "OutlinedButton" -> ButtonDefaults.outlinedShape
        "ElevatedButton" -> ButtonDefaults.elevatedShape
        "FilledTonalButton" -> ButtonDefaults.filledTonalShape
        else -> ButtonDefaults.shape
    }
    when (o.variant) {
        "Button" -> Button({}, modifier, o.enabled, shape, colors, elevation, stroke, padding, content = content)
        "OutlinedButton" -> OutlinedButton({}, modifier, o.enabled, shape, colors, elevation, stroke, padding, content = content)
        "TextButton" -> TextButton({}, modifier, o.enabled, shape, colors, elevation, stroke, padding, content = content)
        "FilledTonalButton" -> FilledTonalButton({}, modifier, o.enabled, shape, colors, elevation, stroke, padding, content = content)
        "ElevatedButton" -> ElevatedButton({}, modifier, o.enabled, shape, colors, elevation, stroke, padding, content = content)
    }
}

// Original geometric line drawings for this project, no external icon assets.
@Composable
private fun ButtonGlyph(name: String, size: Dp, tint: Color) {
    Canvas(Modifier.size(size)) {
        fun line(x: Int, y: Int, endX: Int, endY: Int) {
            val scale = this.size.minDimension / 24f
            drawLine(tint, Offset(x * scale, y * scale), Offset(endX * scale, endY * scale), 2f * scale, StrokeCap.Round)
        }
        when (name) {
            "Add" -> { line(4, 12, 20, 12); line(12, 4, 12, 20) }
            "Check" -> { line(3, 12, 9, 18); line(9, 18, 21, 5) }
            "Close" -> { line(5, 5, 19, 19); line(5, 19, 19, 5) }
        }
    }
}
