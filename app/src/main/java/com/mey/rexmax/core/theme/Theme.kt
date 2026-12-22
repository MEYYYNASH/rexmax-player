package com.mey.rexmax.core.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

enum class AppThemeMode(val label: String, val subtitle: String) {
    DARK_NAVY("Dark Navy", "Deep navy & teal"),
    AMOLED("AMOLED Black", "Pure black OLED"),
    LIGHT("Light Mode", "Daylight contrast")
}

val RexAccent = Color(0xFF36D6C5)
val RexAccentLight = Color(0xFF0D9488)

private val DarkNavyScheme = darkColorScheme(
    primary = RexAccent,
    onPrimary = Color(0xFF061414),
    secondary = Color(0xFF1B2638),
    onSecondary = Color(0xFFF5F7FA),
    background = Color(0xFF080B12),
    onBackground = Color(0xFFF5F7FA),
    surface = Color(0xFF121927),
    onSurface = Color(0xFFF5F7FA),
    surfaceVariant = Color(0xFF1B2638),
    onSurfaceVariant = Color(0xFF929EAF),
    outline = Color(0xFF28354B),
    error = Color(0xFFF87171)
)

private val AmoledScheme = darkColorScheme(
    primary = RexAccent,
    onPrimary = Color(0xFF041212),
    secondary = Color(0xFF131B29),
    onSecondary = Color(0xFFF5F7FA),
    background = Color(0xFF000000),
    onBackground = Color(0xFFF5F7FA),
    surface = Color(0xFF0A0E17),
    onSurface = Color(0xFFF5F7FA),
    surfaceVariant = Color(0xFF131B29),
    onSurfaceVariant = Color(0xFF8B97A8),
    outline = Color(0xFF222B3B),
    error = Color(0xFFF87171)
)

private val LightScheme = lightColorScheme(
    primary = RexAccentLight,
    onPrimary = Color.White,
    secondary = Color(0xFFE6ECF4),
    onSecondary = Color(0xFF0F172A),
    background = Color(0xFFF3F6FA),
    onBackground = Color(0xFF0F172A),
    surface = Color.White,
    onSurface = Color(0xFF0F172A),
    surfaceVariant = Color(0xFFE6ECF4),
    onSurfaceVariant = Color(0xFF475569),
    outline = Color(0xFFCBD5E1),
    error = Color(0xFFDC2626)
)

private val RexTypography = Typography(
    headlineMedium = TextStyle(fontSize = 24.sp, fontWeight = FontWeight.Bold, lineHeight = 30.sp),
    titleLarge = TextStyle(fontSize = 20.sp, fontWeight = FontWeight.Bold, lineHeight = 26.sp),
    titleMedium = TextStyle(fontSize = 16.sp, fontWeight = FontWeight.SemiBold, lineHeight = 22.sp),
    bodyLarge = TextStyle(fontSize = 15.sp, fontWeight = FontWeight.Normal, lineHeight = 22.sp),
    bodyMedium = TextStyle(fontSize = 13.sp, fontWeight = FontWeight.Normal, lineHeight = 18.sp),
    labelMedium = TextStyle(fontSize = 12.sp, fontWeight = FontWeight.SemiBold, lineHeight = 16.sp)
)

@Composable
fun RexMaxTheme(
    themeMode: AppThemeMode,
    content: @Composable () -> Unit
) {
    val colorScheme = when (themeMode) {
        AppThemeMode.DARK_NAVY -> DarkNavyScheme
        AppThemeMode.AMOLED -> AmoledScheme
        AppThemeMode.LIGHT -> LightScheme
    }

    MaterialTheme(
        colorScheme = colorScheme,
        typography = RexTypography,
        content = content
    )
}
