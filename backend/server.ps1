$ErrorActionPreference = "Stop"

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$dataDirectory = Join-Path $PSScriptRoot "data"
$responsesPath = Join-Path $dataDirectory "responses.json"
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:8765/")

New-Item -ItemType Directory -Force -Path $dataDirectory | Out-Null
if (-not (Test-Path -LiteralPath $responsesPath)) {
    [System.IO.File]::WriteAllText($responsesPath, "[]", [System.Text.UTF8Encoding]::new($false))
}

$staticRoutes = @{
    "/" = (Join-Path $projectRoot "index.html")
    "/index.html" = (Join-Path $projectRoot "index.html")
    "/styles.css" = (Join-Path $projectRoot "styles.css")
    "/app.js" = (Join-Path $projectRoot "app.js")
    "/admin" = (Join-Path $PSScriptRoot "admin.html")
    "/admin.html" = (Join-Path $PSScriptRoot "admin.html")
    "/admin.js" = (Join-Path $PSScriptRoot "admin.js")
    "/backend/admin.html" = (Join-Path $PSScriptRoot "admin.html")
    "/backend/admin.js" = (Join-Path $PSScriptRoot "admin.js")
    "/assets/neha-garden.jpeg" = (Join-Path $projectRoot "assets\neha-garden.jpeg")
    "/assets/neha-pink-saree.jpeg" = (Join-Path $projectRoot "assets\neha-pink-saree.jpeg")
    "/assets/neha-festival.jpeg" = (Join-Path $projectRoot "assets\neha-festival.jpeg")
}

function Send-JsonResponse {
    param($Context, [int]$StatusCode, $Value)

    $bytes = [System.Text.Encoding]::UTF8.GetBytes((ConvertTo-Json -InputObject $Value -Depth 6 -Compress))
    $Context.Response.StatusCode = $StatusCode
    $Context.Response.ContentType = "application/json; charset=utf-8"
    $Context.Response.Headers["Cache-Control"] = "no-store"
    $Context.Response.ContentLength64 = $bytes.Length
    $Context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $Context.Response.Close()
}

function Read-SavedResponses {
    $contents = [System.IO.File]::ReadAllText($responsesPath, [System.Text.Encoding]::UTF8)
    if ([string]::IsNullOrWhiteSpace($contents)) {
        return ,@()
    }

    return (ConvertFrom-Json -InputObject $contents -ErrorAction Stop)
}

function Write-SavedResponses {
    param([object[]]$Responses)

    $json = if ($Responses.Count -eq 0) { "[]" } else { ConvertTo-Json -InputObject $Responses -Depth 6 }
    $temporaryPath = "$responsesPath.tmp"
    [System.IO.File]::WriteAllText($temporaryPath, $json, [System.Text.UTF8Encoding]::new($false))
    Move-Item -LiteralPath $temporaryPath -Destination $responsesPath -Force
}

Write-Host "Proposal app: http://127.0.0.1:8765/"
Write-Host "Private results: http://127.0.0.1:8765/admin"
Write-Host "Responses are saved only after the visitor opts in."
Write-Host "Press Ctrl+C to stop the local backend."

$listener.Start()
try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        try {
            $request = $context.Request
            $path = $request.Url.AbsolutePath

            if ($request.HttpMethod -eq "GET" -and $path -eq "/api/responses") {
                $storedResponses = @(Read-SavedResponses)
                Send-JsonResponse $context 200 $storedResponses
                continue
            }

            if ($request.HttpMethod -eq "DELETE" -and $path -eq "/api/responses") {
                Write-SavedResponses @()
                Send-JsonResponse $context 200 @{ cleared = $true }
                continue
            }

            if ($request.HttpMethod -eq "POST" -and $path -eq "/api/responses") {
                if ($request.ContentLength64 -gt 8192) {
                    Send-JsonResponse $context 413 @{ error = "Response is too large." }
                    continue
                }

                $reader = New-Object System.IO.StreamReader($request.InputStream, [System.Text.Encoding]::UTF8)
                $body = $reader.ReadToEnd()
                $reader.Dispose()
                $submitted = ConvertFrom-Json -InputObject $body -ErrorAction Stop
                $answers = @($submitted.quizAnswers)
                if ($submitted.consent -ne $true -or $submitted.proposalResponse -notin @("yes", "no") -or $answers.Count -ne 3) {
                    Send-JsonResponse $context 400 @{ error = "A clear opt-in, three quiz answers, and a Yes/No response are required." }
                    continue
                }

                $reason = ""
                if ($null -ne $submitted.reason) {
                    if ($submitted.reason -isnot [string]) {
                        Send-JsonResponse $context 400 @{ error = "The optional note must be text." }
                        continue
                    }
                    $reason = $submitted.reason.Trim()
                    if ($reason.Length -gt 500) {
                        Send-JsonResponse $context 400 @{ error = "The optional note is too long." }
                        continue
                    }
                }

                $savedAnswers = @()
                foreach ($answer in $answers) {
                    $questionText = [string]$answer.question
                    $answerText = [string]$answer.answer
                    if ([string]::IsNullOrWhiteSpace($questionText) -or [string]::IsNullOrWhiteSpace($answerText) -or $questionText.Length -gt 160 -or $answerText.Length -gt 160) {
                        throw "The submitted quiz answers are invalid."
                    }
                    $savedAnswers += [ordered]@{
                        question = $questionText
                        answer = $answerText
                    }
                }

                $responses = @(Read-SavedResponses)
                $responses += [ordered]@{
                    receivedAt = [DateTime]::UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
                    proposalResponse = [string]$submitted.proposalResponse
                    reason = $reason
                    quizAnswers = $savedAnswers
                }
                Write-SavedResponses $responses
                Send-JsonResponse $context 201 @{ saved = $true }
                continue
            }

            if ($request.HttpMethod -eq "GET" -and $staticRoutes.ContainsKey($path)) {
                $filePath = $staticRoutes[$path]
                if (-not (Test-Path -LiteralPath $filePath -PathType Leaf)) {
                    Send-JsonResponse $context 404 @{ error = "File not found." }
                    continue
                }
                $extension = [System.IO.Path]::GetExtension($filePath).ToLowerInvariant()
                $contentType = switch ($extension) {
                    ".html" { "text/html; charset=utf-8" }
                    ".css" { "text/css; charset=utf-8" }
                    ".js" { "text/javascript; charset=utf-8" }
                    ".jpeg" { "image/jpeg" }
                    default { "application/octet-stream" }
                }
                $bytes = [System.IO.File]::ReadAllBytes($filePath)
                $context.Response.StatusCode = 200
                $context.Response.ContentType = $contentType
                $context.Response.Headers["Cache-Control"] = "no-store"
                $context.Response.Headers["X-Content-Type-Options"] = "nosniff"
                $context.Response.ContentLength64 = $bytes.Length
                $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
                $context.Response.Close()
                continue
            }

            Send-JsonResponse $context 404 @{ error = "Not found." }
        } catch {
            Write-Host "Request failed: $($_.Exception.Message)"
            try {
                if (-not $context.Response.OutputStream.CanWrite) {
                    $context.Response.Abort()
                } else {
                    Send-JsonResponse $context 400 @{ error = "The response could not be processed." }
                }
            } catch {
                $context.Response.Abort()
            }
        }
    }
} finally {
    $listener.Stop()
    $listener.Close()
}
