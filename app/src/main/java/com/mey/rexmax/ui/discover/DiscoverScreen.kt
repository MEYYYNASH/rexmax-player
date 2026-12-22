package com.mey.rexmax.ui.discover

import android.annotation.SuppressLint
import android.net.Uri
import android.view.ViewGroup
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.WifiOff
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.mey.rexmax.core.utils.UrlValidator
import com.mey.rexmax.data.database.entities.SearchHistoryEntity

private val SUGGESTIONS = listOf("4K Nature", "Acoustic Live", "Documentary", "Space", "Coding")

@SuppressLint("SetJavaScriptEnabled")
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun DiscoverScreen(
    pendingQuery: String?,
    onConsumePendingQuery: () -> Unit,
    searchHistory: List<SearchHistoryEntity>,
    isOnline: Boolean,
    onRecordSearch: (String) -> Unit,
    onClearSearchHistory: () -> Unit,
    onVideoSelected: (videoId: String, title: String) -> Unit
) {
    var inputQuery by remember { mutableStateOf("") }
    var activeUrl by remember { mutableStateOf<String?>(null) }
    var isLoading by remember { mutableStateOf(false) }
    var webError by remember { mutableStateOf<String?>(null) }
    var webViewRef by remember { mutableStateOf<WebView?>(null) }

    fun submitQuery(raw: String) {
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) return
        inputQuery = trimmed
        webError = null

        val ytId = UrlValidator.extractYouTubeId(trimmed)
        if (ytId != null) {
            onRecordSearch(trimmed)
            onVideoSelected(ytId, "YouTube Video ($ytId)")
            return
        }

        onRecordSearch(trimmed)
        val searchUrl = "https://m.youtube.com/results?search_query=${Uri.encode(trimmed)}"
        activeUrl = searchUrl
        isLoading = true
        webViewRef?.loadUrl(searchUrl)
    }

    LaunchedEffect(pendingQuery) {
        if (!pendingQuery.isNullOrBlank()) {
            val q = pendingQuery
            onConsumePendingQuery()
            submitQuery(q)
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            webViewRef?.apply {
                stopLoading()
                destroy()
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(
                value = inputQuery,
                onValueChange = { inputQuery = it },
                placeholder = { Text("Search YouTube or paste video link") },
                leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
                singleLine = true,
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                keyboardActions = KeyboardActions(onSearch = { submitQuery(inputQuery) }),
                modifier = Modifier.weight(1f)
            )
            Button(
                enabled = inputQuery.isNotBlank(),
                onClick = { submitQuery(inputQuery) }
            ) {
                Text("Go")
            }
        }

        if (activeUrl == null) {
            if (searchHistory.isNotEmpty()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Search History", style = MaterialTheme.typography.titleMedium)
                    TextButton(onClick = onClearSearchHistory) { Text("Clear") }
                }
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    searchHistory.take(10).forEach { entry ->
                        FilterChip(
                            selected = false,
                            onClick = { submitQuery(entry.query) },
                            label = { Text(entry.query) }
                        )
                    }
                }
            }

            Text("Suggestions", style = MaterialTheme.typography.titleMedium)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                SUGGESTIONS.forEach { term ->
                    FilterChip(
                        selected = false,
                        onClick = { submitQuery(term) },
                        label = { Text(term) }
                    )
                }
            }

            Surface(
                shape = RoundedCornerShape(16.dp),
                color = MaterialTheme.colorScheme.surface
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text("Official YouTube Web Discovery", style = MaterialTheme.typography.titleMedium)
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        "Search loads the official YouTube mobile website inside a restricted WebView without an API key. Tap any video to open the official embedded player.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        } else if (!isOnline) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(Icons.Default.WifiOff, contentDescription = null, tint = MaterialTheme.colorScheme.error)
                    Spacer(modifier = Modifier.height(8.dp))
                    Text("No Internet Connection", style = MaterialTheme.typography.titleMedium)
                    Text(
                        "Your local Library remains available offline.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        } else {
            if (isLoading) {
                LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
            }
            webError?.let { msg ->
                Surface(shape = RoundedCornerShape(12.dp), color = MaterialTheme.colorScheme.surface) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text("YouTube Unavailable", style = MaterialTheme.typography.titleMedium)
                        Text(msg, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Button(onClick = { activeUrl?.let { webViewRef?.loadUrl(it) } }) { Text("Retry") }
                    }
                }
            }
            AndroidView(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                factory = { ctx ->
                    WebView(ctx).apply {
                        layoutParams = ViewGroup.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.MATCH_PARENT
                        )
                        settings.javaScriptEnabled = true
                        settings.domStorageEnabled = true
                        settings.allowFileAccess = false
                        settings.allowContentAccess = false
                        settings.cacheMode = WebSettings.LOAD_DEFAULT
                        webViewClient = object : WebViewClient() {
                            override fun onPageFinished(view: WebView?, url: String?) {
                                isLoading = false
                            }

                            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                                val url = request?.url?.toString() ?: return true
                                val ytId = UrlValidator.extractYouTubeId(url)
                                if (ytId != null && (url.contains("/watch") || url.contains("youtu.be/") || url.contains("/shorts/"))) {
                                    onVideoSelected(ytId, view?.title?.removeSuffix(" - YouTube") ?: "YouTube Video")
                                    return true
                                }
                                val host = request.url?.host?.lowercase() ?: return true
                                val allowed = host.endsWith("youtube.com") || host.endsWith("youtu.be")
                                return !allowed
                            }

                            override fun onReceivedError(
                                view: WebView?,
                                request: WebResourceRequest?,
                                error: WebResourceError?
                            ) {
                                if (request?.isForMainFrame == true) {
                                    isLoading = false
                                    webError = error?.description?.toString() ?: "Failed to load YouTube search."
                                }
                            }
                        }
                        activeUrl?.let { loadUrl(it) }
                        webViewRef = this
                    }
                }
            )
        }
    }
}
