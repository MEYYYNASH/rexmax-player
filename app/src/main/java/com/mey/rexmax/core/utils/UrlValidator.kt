package com.mey.rexmax.core.utils

import android.net.Uri
import java.util.Locale

data class DirectUrlValidation(
    val isValid: Boolean,
    val isHttps: Boolean,
    val formatLabel: String,
    val normalizedUrl: String,
    val errorMessage: String? = null
)

object UrlValidator {

    private val ytIdRegex = Regex("^[a-zA-Z0-9_-]{11}$")

    fun extractYouTubeId(raw: String): String? {
        val trimmed = raw.trim()
        if (ytIdRegex.matches(trimmed)) return trimmed

        return try {
            val uri = Uri.parse(trimmed)
            val host = (uri.host ?: "").lowercase(Locale.US).removePrefix("www.")
            when (host) {
                "youtu.be" -> uri.pathSegments.firstOrNull()?.takeIf { ytIdRegex.matches(it) }
                "youtube.com", "m.youtube.com", "music.youtube.com" -> {
                    val v = uri.getQueryParameter("v")
                    if (v != null && ytIdRegex.matches(v)) return v
                    val segs = uri.pathSegments
                    if (segs.size >= 2 && (segs[0] == "embed" || segs[0] == "shorts" || segs[0] == "live")) {
                        segs[1].takeIf { ytIdRegex.matches(it) }
                    } else {
                        null
                    }
                }
                else -> null
            }
        } catch (_: Exception) {
            null
        }
    }

    fun validateDirectStreamUrl(raw: String): DirectUrlValidation {
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) {
            return DirectUrlValidation(false, false, "STREAM", "", "Paste a streaming URL to play.")
        }

        val uri = try {
            Uri.parse(trimmed)
        } catch (_: Exception) {
            return DirectUrlValidation(false, false, "STREAM", trimmed, "Invalid URL syntax.")
        }

        val scheme = (uri.scheme ?: "").lowercase(Locale.US)
        if (scheme != "https") {
            return DirectUrlValidation(
                isValid = false,
                isHttps = false,
                formatLabel = "STREAM",
                normalizedUrl = trimmed,
                errorMessage = if (scheme == "http") {
                    "Only secure HTTPS URLs are permitted."
                } else {
                    "Enter a valid URL starting with https://"
                }
            )
        }

        if (uri.host.isNullOrBlank()) {
            return DirectUrlValidation(false, true, "STREAM", trimmed, "URL must include a valid host.")
        }

        if (extractYouTubeId(trimmed) != null) {
            return DirectUrlValidation(
                isValid = false,
                isHttps = true,
                formatLabel = "YOUTUBE",
                normalizedUrl = trimmed,
                errorMessage = "YouTube links play in Discover using the official YouTube player."
            )
        }

        val lowerPath = (uri.path ?: "").lowercase(Locale.US)
        val formatLabel = when {
            lowerPath.endsWith(".m3u8") || trimmed.lowercase(Locale.US).contains(".m3u8") -> "HLS"
            lowerPath.endsWith(".mpd") || trimmed.lowercase(Locale.US).contains(".mpd") -> "DASH"
            lowerPath.endsWith(".mp4") || lowerPath.endsWith(".m4v") -> "MP4"
            lowerPath.endsWith(".webm") -> "WEBM"
            else -> "STREAM"
        }

        return DirectUrlValidation(
            isValid = true,
            isHttps = true,
            formatLabel = formatLabel,
            normalizedUrl = uri.toString()
        )
    }

    fun formatDurationMs(ms: Long): String {
        if (ms <= 0L) return "0:00"
        val totalSec = ms / 1000L
        val hrs = totalSec / 3600L
        val mins = (totalSec % 3600L) / 60L
        val secs = totalSec % 60L
        return if (hrs > 0L) {
            String.format(Locale.US, "%d:%02d:%02d", hrs, mins, secs)
        } else {
            String.format(Locale.US, "%d:%02d", mins, secs)
        }
    }
}
