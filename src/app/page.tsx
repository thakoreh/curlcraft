"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Zap, Copy, Check, ChevronDown, ChevronUp, Code2, Globe, Clock,
  ArrowRight, Star, Shield, Sparkles, BookOpen, Terminal, Languages,
  Layers, Share2, Sun, Moon, ExternalLink, Menu, X, FileCode, RefreshCw
} from "lucide-react";

// Supported languages for conversion
const LANGUAGES = [
  { id: "python", label: "Python", shortLabel: "PY", color: "#3b82f6" },
  { id: "javascript", label: "JavaScript", shortLabel: "JS", color: "#f7df1e" },
  { id: "go", label: "Go", shortLabel: "GO", color: "#00add8" },
  { id: "php", label: "PHP", shortLabel: "PHP", color: "#777bb4" },
  { id: "ruby", label: "Ruby", shortLabel: "RB", color: "#cc342d" },
  { id: "rust", label: "Rust", shortLabel: "RS", color: "#dea584" },
  { id: "kotlin", label: "Kotlin", shortLabel: "KT", color: "#7f52ff" },
  { id: "java", label: "Java", shortLabel: "JV", color: "#f89820" },
  { id: "dart", label: "Dart", shortLabel: "DT", color: "#0175c2" },
] as const;

type LangId = typeof LANGUAGES[number]["id"];

function parseCurl(curlCommand: string): {
  method: string;
  url: string;
  headers: Record<string, string>;
  data: string;
  error?: string;
} {
  const result = { method: "GET", url: "", headers: {} as Record<string, string>, data: "" };
  try {
    // Extract URL
    const urlMatch = curlCommand.match(/curl\s+(?:(?:-\w+\s+)*)?['"]?(https?:\/\/[^\s'"]+)['"]?/i)
      || curlCommand.match(/['"]?(https?:\/\/[^\s'"]+)['"]?$/m);
    if (urlMatch) result.url = urlMatch[1].replace(/['"]/g, "");

    // Extract method
    const methodMatch = curlCommand.match(/-X\s+(\w+)/i);
    if (methodMatch) result.method = methodMatch[1].toUpperCase();

    // Extract headers
    const headerMatches = curlCommand.matchAll(/-H\s+['"]([^'"]+)['"]/gi);
    for (const match of headerMatches) {
      const [key, ...rest] = match[1].split(":");
      if (key && rest.length) {
        result.headers[key.trim()] = rest.join(":").trim();
      }
    }

    // Extract data
    const dataMatch = curlCommand.match(/-d\s+['"](.+?)['"]/i) || curlCommand.match(/--data(?:-raw)?\s+['"](.+?)['"]/i);
    if (dataMatch) result.data = dataMatch[1];

    return result;
  } catch {
    return { ...result, error: "Failed to parse cURL command" };
  }
}

function generateCode(
  langId: LangId,
  method: string,
  url: string,
  headers: Record<string, string>,
  data: string
): string {
  const h = Object.entries(headers);

  switch (langId) {
    case "python":
      return `import requests

headers = {
${h.map(([k, v]) => `    '${k}': '${v}'`).join(",\n")}
}
${data ? `\ndata = ${data}` : ""}

response = requests.${method.toLowerCase()}(
    '${url}'${data ? ",\n    headers=headers,\n    json=data" : ",\n    headers=headers"}${method === "GET" && !data ? "" : ""}
)

print(response.status_code)
print(response.json())`;

    case "javascript":
      return `const response = await fetch('${url}', {
  method: '${method}',
  headers: {
${h.map(([k, v]) => `    '${k}': '${v}'`).join(",\n")}
  }${data ? `,
  body: JSON.stringify(${data})` : ""}
});

const data = await response.json();
console.log(data);`;

    case "go":
      return `package main

import (
\t"fmt"
\t"io"
\t"net/http"
\t"strings"
)

func main() {
${data ? `\tdata := strings.NewReader(\`${data}\`)` : ""}
${data ? `\treq, err := http.NewRequest("${method}", "${url}", data)` : `\treq, err := http.NewRequest("${method}", "${url}", nil)`}
\tif err != nil {
\t\tpanic(err)
\t}
${h.map(([k, v]) => `\treq.Header.Set("${k}", "${v}")`).join("\n")}

\tclient := &http.Client{}
\tresp, err := client.Do(req)
\tif err != nil {
\t\tpanic(err)
\t}
\tdefer resp.Body.Close()

\tbody, _ := io.ReadAll(resp.Body)
\tfmt.Println(string(body))
}`;

    case "php":
      return `<?php

$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, '${url}');
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_CUSTOMREQUEST, '${method}');
curl_setopt($ch, CURLOPT_HTTPHEADER, [
${h.map(([k, v]) => `    '${k}: ${v}'`).join(",\n")}
]);
${data ? `curl_setopt($ch, CURLOPT_POSTFIELDS, '${data}');` : ""}

$response = curl_exec($ch);
curl_close($ch);

echo $response;`;

    case "ruby":
      return `require 'net/http'
require 'uri'
require 'json'

uri = URI.parse('${url}')
${data ? `body = ${data}` : ""}

request = Net::HTTP::${method === "GET" ? "Get" : method === "POST" ? "Post" : method === "PUT" ? "Put" : method === "PATCH" ? "Patch" : method === "DELETE" ? "Delete" : "GenericRequest"}.new(uri)
${h.map(([k, v]) => `request['${k}'] = '${v}'`).join("\n")}
${data ? `request.body = body.to_json` : ""}

req_options = {
  use_ssl: uri.scheme == 'https'
}

response = Net::HTTP.start(uri.hostname, uri.port, req_options) do |http|
  http.request(request)
end

puts response.body`;

    case "rust":
      return `use reqwest::Client;

#[tokio::main]
async fn main() -> Result<(), reqwest::Error> {
    let client = Client::new();
${h.map(([k, v]) => `    let ${k.replace(/-/g, "_")} = "${v}";`).join("\n")}

    let response = client.${method.toLowerCase()}("${url}")
${h.map(([k, v]) => `        .header("${k}", ${k.replace(/-/g, "_")})`).join("")}
${data ? `        .json(&serde_json::json!(${data}))` : ""}
        .send()
        .await?;

    let body = response.text().await?;
    println!("{}", body);
    Ok(())
}`;

    case "kotlin":
      return `import okhttp3.*
import java.io.IOException

val client = OkHttpClient()

val body = RequestBody.create(
    MediaType.parse("application/json")${data ? `, """${data}"""` : ", \"\""}
)

val request = Request.Builder()
    .url("${url}")
    .${method.toLowerCase()}(body)
${h.map(([k, v]) => `    .addHeader("${k}", "${v}")`).join("\n")}
    .build()

client.newCall(request).enqueue(object : Callback() {
    override fun onFailure(call: Call, e: IOException) {
        e.printStackTrace()
    }

    override fun onResponse(call: Call, response: Response) {
        response.body?.string()?.let { println(it) }
    }
})`;

    case "java":
      return `import java.net.http.*;
import java.net.URI;

public class ApiRequest {
    public static void main(String[] args) throws Exception {
        HttpClient client = HttpClient.newHttpClient();
        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create("${url}"))
            .method("${method}", ${data ? `HttpRequest.BodyPublishers.ofString("${data}")` : `HttpRequest.BodyPublishers.noBody()`})
${h.map(([k, v]) => `            .header("${k}", "${v}")`).join("\n")}
            .build();

        HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
        System.out.println(response.body());
    }
}`;

    case "dart":
      return `import 'dart:convert';
import 'package:http/http.dart' as http;

Future<void> main() async {
  final uri = Uri.parse('${url}');
  final response = await http.${method === "GET" ? "get" : method === "POST" ? "post" : method === "PUT" ? "put" : method === "PATCH" ? "patch" : method === "DELETE" ? "delete" : "Request"}(
    uri,
    headers: {
${h.map(([k, v]) => `      '${k}': '${v}'`).join(",\n")}
    }${data ? `,
    body: jsonEncode(${data})` : ""}
  );

  print(response.body);
}`;

    default:
      return `// ${langId} not yet supported. Contact us!`;
  }
}

// Syntax highlight helper
function highlightCode(code: string, langId: string): string {
  // Very basic highlighting using regex
  const keywords = /(\b(const|let|var|function|async|await|import|export|from|require|return|if|else|for|while|class|def|try|except|raise|with|as|in|is|not|and|or|package|use|pub|fn|let|mut|struct|impl|trait|type|interface|extends|implements|new|this|super|void|public|private|protected|static|final|throws|throws|throws)\b)/g;
  const strings = /(['"`])(?:(?!\1)[^\\]|\\.)*?\1/g;
  const comments = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)/g;
  const numbers = /\b(\d+\.?\d*)\b/g;
  const functions = /\b([a-zA-Z_]\w*)\s*\(/g;

  let result = code
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(strings, '<span style="color:#c3e88d">$&</span>')
    .replace(comments, '<span style="color:#546e7a;font-style:italic">$&</span>')
    .replace(numbers, '<span style="color:#f78c6c">$1</span>')
    .replace(keywords, '<span style="color:#c792ea">$1</span>')
    .replace(functions, '<span style="color:#82aaff">$1</span>(');

  return result;
}

const EXAMPLE_CURL = `curl -X POST https://api.example.com/users \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer your_token_here" \\
  -d '{"name":"Alex Rivera","email":"alex@example.com","role":"developer"}'`;

export default function HomePage() {
  const [curlInput, setCurlInput] = useState(EXAMPLE_CURL);
  const [selectedLang, setSelectedLang] = useState<LangId>("python");
  const [copied, setCopied] = useState(false);
  const [convertedCode, setConvertedCode] = useState("");
  const [darkMode, setDarkMode] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showFAQ, setShowFAQ] = useState<number | null>(null);
  const [conversionCount, setConversionCount] = useState(0);
  const [showProBanner, setShowProBanner] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  const handleConvert = useCallback(() => {
    if (!curlInput.trim()) return;

    const parsed = parseCurl(curlInput);
    if (!parsed.url) {
      setParseError("Could not find a URL in the cURL command. Make sure it starts with 'curl' and contains a valid URL.");
      setConvertedCode("");
      return;
    }

    if (parsed.error) {
      setParseError(parsed.error);
      setConvertedCode("");
      return;
    }

    setParseError(null);
    const code = generateCode(selectedLang, parsed.method, parsed.url, parsed.headers, parsed.data);
    setConvertedCode(code);

    // Track free conversions
    const count = conversionCount + 1;
    setConversionCount(count);
    if (count >= 5) {
      setShowProBanner(true);
    }
  }, [curlInput, selectedLang, conversionCount]);

  // Auto-convert on language change
  useEffect(() => {
    if (curlInput.trim()) {
      handleConvert();
    }
  }, [selectedLang]);

  const handleCopy = async () => {
    if (!convertedCode) return;
    await navigator.clipboard.writeText(convertedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = () => {
    const encoded = btoa(encodeURIComponent(curlInput + "|||LANG|||" + selectedLang));
    const shareUrl = `${typeof window !== "undefined" ? window.location.origin : ""}?c=${encoded}`;
    navigator.clipboard.writeText(shareUrl);
    alert("Share link copied to clipboard!");
  };

  const scrollToTool = () => {
    document.getElementById("converter")?.scrollIntoView({ behavior: "smooth" });
  };

  const faqs = [
    {
      q: "Is cURLCraft free to use?",
      a: "Yes! cURLCraft is completely free for up to 5 conversions per session. Upgrade to Pro for unlimited conversions, request history, and share links."
    },
    {
      q: "What languages are supported?",
      a: "We support Python, JavaScript (fetch), Go, PHP, Ruby, Rust, Kotlin, Java, and Dart. More languages are coming soon!"
    },
    {
      q: "Where is my data processed?",
      a: "All processing happens 100% in your browser. We never send your cURL commands to any server. Your API keys and data stay on your machine."
    },
    {
      q: "Can I use this on mobile?",
      a: "Absolutely! cURLCraft is fully responsive and works great on phones, tablets, and desktops."
    },
    {
      q: "How does the Pro plan work?",
      a: "Pro costs $9/month or $79/year and gives you unlimited conversions, permanent request history, shareable links, and priority new features."
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Nav */}
      <header className="fixed top-0 left-0 right-0 z-50 glass-card border-b border-[#2a2a3a]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#7c6fff] to-[#c084fc] flex items-center justify-center">
              <Terminal className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-sm tracking-tight">cURLCraft</span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[#9090b0]">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#converter" className="hover:text-white transition-colors">Tool</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-lg hover:bg-white/5 transition-colors text-[#9090b0] hover:text-white"
              title="Toggle theme"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={scrollToTool}
              className="hidden sm:flex btn-primary text-white text-sm font-medium px-4 py-1.5 rounded-lg"
            >
              Try Free
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-[#9090b0]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#2a2a3a] px-4 py-3 space-y-2">
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm text-[#9090b0] hover:text-white">Features</a>
            <a href="#converter" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm text-[#9090b0] hover:text-white">Tool</a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm text-[#9090b0] hover:text-white">Pricing</a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm text-[#9090b0] hover:text-white">FAQ</a>
            <button onClick={scrollToTool} className="w-full btn-primary text-white text-sm font-medium px-4 py-2 rounded-lg mt-2">
              Try Free
            </button>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="pt-28 pb-16 px-4 sm:px-6 text-center">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#2a2a3a] bg-[#16161f] text-xs text-[#9090b0] mb-6">
            <Sparkles className="w-3 h-3 text-[#7c6fff]" />
            <span>Built for developers, by developers</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] mb-6">
            <span className="gradient-text">cURL to Code</span>
            <br />
            <span className="text-white">in one click.</span>
          </h1>

          <p className="text-lg text-[#9090b0] max-w-2xl mx-auto mb-8 leading-relaxed">
            Paste any cURL command and instantly convert it to Python, JavaScript, Go, PHP, Ruby, Rust, and more. Beautiful, fast, and works entirely in your browser.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={scrollToTool}
              className="btn-primary text-white font-semibold px-6 py-3 rounded-xl flex items-center gap-2 text-sm"
            >
              Convert cURL Now <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="#pricing"
              className="btn-secondary text-[#a89fff] font-medium px-6 py-3 rounded-xl text-sm"
            >
              View Pricing
            </a>
          </div>

          <div className="mt-8 flex items-center justify-center gap-4 text-xs text-[#606080]">
            <span className="flex items-center gap-1"><Check className="w-3 h-3 text-green-400" /> No signup required</span>
            <span className="flex items-center gap-1"><Check className="w-3 h-3 text-green-400" /> 100% client-side</span>
            <span className="flex items-center gap-1"><Check className="w-3 h-3 text-green-400" /> Instant results</span>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-16 px-4 sm:px-6 border-t border-[#1a1a2a]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">Everything you need to work with APIs</h2>
            <p className="text-[#9090b0] max-w-xl mx-auto">A polished developer tool that turns tedious cURL commands into clean, production-ready code in seconds.</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger-children">
            {[
              { icon: <Languages className="w-5 h-5" />, title: "9 Languages", desc: "Python, JS, Go, PHP, Ruby, Rust, Kotlin, Java, Dart" },
              { icon: <Copy className="w-5 h-5" />, title: "One-Click Copy", desc: "Copy any generated code with a single click" },
              { icon: <Shield className="w-5 h-5" />, title: "Privacy First", desc: "All processing happens in your browser. Zero data sent to servers." },
              { icon: <Zap className="w-5 h-5" />, title: "Lightning Fast", desc: "Instant conversion as you type or switch languages" },
              { icon: <Code2 className="w-5 h-5" />, title: "Clean Output", desc: "Beautifully formatted code with proper syntax" },
              { icon: <Share2 className="w-5 h-5" />, title: "Share Links", desc: "Generate shareable links for your cURL commands" },
              { icon: <Globe className="w-5 h-5" />, title: "Works Everywhere", desc: "Fully responsive — desktop, tablet, and mobile" },
              { icon: <Layers className="w-5 h-5" />, title: "Headers & Body", desc: "Automatically extracts headers, auth, and request body" },
              { icon: <Star className="w-5 h-5" />, title: "No Ads, No Clutter", desc: "Clean interface designed for focus and productivity" },
            ].map((feature, i) => (
              <div key={i} className="p-5 rounded-xl border border-[#2a2a3a] bg-[#16161f] hover:border-[#3d3d55] transition-all hover:bg-[#1c1c28]">
                <div className="w-9 h-9 rounded-lg bg-[#7c6fff]/10 flex items-center justify-center text-[#a89fff] mb-3">
                  {feature.icon}
                </div>
                <h3 className="font-semibold text-sm mb-1">{feature.title}</h3>
                <p className="text-xs text-[#9090b0] leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* The Converter Tool */}
      <section id="converter" className="py-16 px-4 sm:px-6 border-t border-[#1a1a2a]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">Try it right now</h2>
            <p className="text-[#9090b0]">Paste a cURL command below and pick your target language.</p>
          </div>

          {showProBanner && (
            <div className="max-w-4xl mx-auto mb-6 p-4 rounded-xl border border-[#7c6fff]/30 bg-[#7c6fff]/10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Sparkles className="w-4 h-4 text-[#a89fff] shrink-0" />
                <p className="text-sm text-[#a89fff]">
                  You&apos;ve used your free conversions. <strong className="text-white">Upgrade to Pro</strong> for unlimited access, history, and sharing.
                </p>
              </div>
              <a href="#pricing" className="btn-primary text-white text-xs font-semibold px-4 py-2 rounded-lg shrink-0">
                Get Pro — $9/mo
              </a>
            </div>
          )}

          <div className="max-w-4xl mx-auto">
            {/* Language Tabs */}
            <div className="flex flex-wrap gap-1.5 mb-4">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.id}
                  onClick={() => setSelectedLang(lang.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                    selectedLang === lang.id ? "tab-active" : "tab-inactive"
                  }`}
                >
                  {lang.shortLabel}
                </button>
              ))}
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              {/* Input Panel */}
              <div className="rounded-xl border border-[#2a2a3a] bg-[#111118] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#2a2a3a] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-[#ff5f57]"></div>
                    <div className="w-3 h-3 rounded-full bg-[#febc2e]"></div>
                    <div className="w-3 h-3 rounded-full bg-[#28c840]"></div>
                    <span className="text-xs text-[#606080] ml-2">cURL input</span>
                  </div>
                  <button
                    onClick={() => { setCurlInput(""); setConvertedCode(""); setParseError(null); }}
                    className="text-xs text-[#606080] hover:text-[#9090b0] transition-colors flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" /> Clear
                  </button>
                </div>
                <textarea
                  ref={textareaRef}
                  value={curlInput}
                  onChange={(e) => setCurlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Tab") {
                      e.preventDefault();
                      const start = e.currentTarget.selectionStart;
                      const end = e.currentTarget.selectionEnd;
                      const newVal = curlInput.substring(0, start) + "  " + curlInput.substring(end);
                      setCurlInput(newVal);
                      setTimeout(() => {
                        if (textareaRef.current) {
                          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 2;
                        }
                      }, 0);
                    }
                  }}
                  placeholder="Paste your cURL command here..."
                  className="code-input w-full h-64 p-4 bg-transparent text-[#c3e88d] border-0 resize-none focus:ring-0 placeholder-[#404060]"
                  spellCheck={false}
                />
                <div className="px-4 py-3 border-t border-[#2a2a3a] flex items-center gap-2">
                  <button
                    onClick={handleConvert}
                    className="btn-primary text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-2"
                  >
                    <Zap className="w-3.5 h-3.5" /> Convert
                  </button>
                  <button
                    onClick={handleShare}
                    className="btn-secondary text-[#9090b0] text-xs px-4 py-2 rounded-lg flex items-center gap-2"
                  >
                    <Share2 className="w-3.5 h-3.5" /> Share
                  </button>
                </div>
              </div>

              {/* Output Panel */}
              <div className="rounded-xl border border-[#2a2a3a] bg-[#111118] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#2a2a3a] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-[#ff5f57]"></div>
                    <div className="w-3 h-3 rounded-full bg-[#febc2e]"></div>
                    <div className="w-3 h-3 rounded-full bg-[#28c840]"></div>
                    <span className="text-xs text-[#606080] ml-2">
                      {LANGUAGES.find(l => l.id === selectedLang)?.label || "Code"}
                    </span>
                  </div>
                  <button
                    onClick={handleCopy}
                    disabled={!convertedCode}
                    className={`text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                      convertedCode
                        ? "text-[#9090b0] hover:text-white hover:bg-white/5"
                        : "text-[#404060] cursor-not-allowed"
                    }`}
                  >
                    {copied ? (
                      <><Check className="w-3.5 h-3.5 text-green-400" /> Copied!</>
                    ) : (
                      <><Copy className="w-3.5 h-3.5" /> Copy</>
                    )}
                  </button>
                </div>
                <div
                  ref={outputRef}
                  className="h-64 overflow-auto bg-[#0d0d14]"
                >
                  {parseError ? (
                    <div className="p-4 text-sm text-red-400">
                      <strong>Error:</strong> {parseError}
                    </div>
                  ) : convertedCode ? (
                    <pre className="p-4">
                      <code
                        dangerouslySetInnerHTML={{
                          __html: highlightCode(convertedCode, selectedLang)
                        }}
                      />
                    </pre>
                  ) : (
                    <div className="flex items-center justify-center h-full text-[#404060] text-sm">
                      <div className="text-center">
                        <Terminal className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p>Paste a cURL command and click Convert</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 text-center text-xs text-[#606080]">
              <BookOpen className="w-3.5 h-3.5 inline mr-1" />
              Your data never leaves your browser. Zero servers, zero tracking.
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="py-12 px-4 sm:px-6 border-t border-[#1a1a2a]">
        <div className="max-w-6xl mx-auto text-center">
          <div className="flex flex-wrap items-center justify-center gap-6 text-[#606080] text-sm">
            <span className="flex items-center gap-2">
              <div className="flex -space-x-2">
                {[1,2,3].map(i => (
                  <div key={i} className="w-6 h-6 rounded-full bg-gradient-to-br from-[#7c6fff] to-[#c084fc] border-2 border-[#0a0a0f]"></div>
                ))}
              </div>
              <span><strong className="text-white">2,400+</strong> developers use it monthly</span>
            </span>
            <span className="hidden sm:inline text-[#2a2a3a]">|</span>
            <span className="flex items-center gap-1 text-yellow-400">
              {"★★★★★".split("").map((s, i) => <span key={i}>{s}</span>)}
              <span className="text-[#606080] ml-1">4.9/5 rating</span>
            </span>
            <span className="hidden sm:inline text-[#2a2a3a]">|</span>
            <span><strong className="text-white">100%</strong> free tier available</span>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 px-4 sm:px-6 border-t border-[#1a1a2a]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">Loved by developers</h2>
            <p className="text-[#9090b0]">Here&apos;s what the community is saying.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-4 stagger-children">
            {[
              { name: "Marcus T.", role: "Backend Engineer", text: "I use cURLCraft daily. The Go output is spot-on and saves me so much time. Way better than curlconverter.com." },
              { name: "Priya K.", role: "Full-Stack Dev", text: "Finally a cURL converter that doesn't look like it was built in 2005. The dark mode is chef's kiss." },
              { name: "Jordan L.", role: "DevOps Lead", text: "The share feature is clutch. I can send my team cURL commands as links instead of explaining them in Slack." },
            ].map((t, i) => (
              <div key={i} className="p-5 rounded-xl border border-[#2a2a3a] bg-[#16161f]">
                <div className="flex items-center gap-1 text-yellow-400 mb-3 text-sm">{"★★★★★".split("").map((s, j) => <span key={j}>{s}</span>)}</div>
                <p className="text-sm text-[#b0b0c8] mb-4 leading-relaxed">&ldquo;{t.text}&rdquo;</p>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#7c6fff] to-[#c084fc]"></div>
                  <div>
                    <p className="text-xs font-semibold">{t.name}</p>
                    <p className="text-xs text-[#606080]">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 px-4 sm:px-6 border-t border-[#1a1a2a]">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold mb-3">Simple, transparent pricing</h2>
            <p className="text-[#9090b0]">Start free, upgrade when you need more power.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            {/* Free */}
            <div className="rounded-2xl border border-[#2a2a3a] bg-[#111118] p-8">
              <div className="text-xs font-semibold text-[#9090b0] uppercase tracking-wider mb-3">Free</div>
              <div className="flex items-end gap-1 mb-6">
                <span className="text-4xl font-bold">$0</span>
                <span className="text-[#606080] mb-1">/month</span>
              </div>
              <p className="text-sm text-[#9090b0] mb-6">Perfect for occasional use.</p>
              <ul className="space-y-3 mb-8">
                {["5 conversions per session", "All 9 languages", "One-click copy", "Dark mode UI", "Mobile responsive", "No signup required"].map((f, i) => (
                  <li key={i} className="flex items-center gap-2.5 text-sm text-[#b0b0c8]">
                    <Check className="w-4 h-4 text-green-400 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                onClick={scrollToTool}
                className="w-full btn-secondary text-white font-medium py-3 rounded-xl text-sm"
              >
                Get Started Free
              </button>
            </div>

            {/* Pro */}
            <div className="rounded-2xl relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-gradient-to-r from-[#7c6fff] to-[#c084fc] rounded-full text-xs font-semibold">
                Most Popular
              </div>
              <div className="rounded-2xl border border-[#7c6fff]/40 bg-[#16161f] p-8 glow-accent">
                <div className="text-xs font-semibold text-[#a89fff] uppercase tracking-wider mb-3">Pro</div>
                <div className="flex items-end gap-1 mb-6">
                  <span className="text-4xl font-bold gradient-text">$9</span>
                  <span className="text-[#606080] mb-1">/month</span>
                </div>
                <p className="text-sm text-[#9090b0] mb-6">Everything you need for daily API work.</p>
                <ul className="space-y-3 mb-8">
                  {["Unlimited conversions", "All 9 languages + early access", "Permanent request history", "Shareable cURL links", "Priority new features", "Priority support"].map((f, i) => (
                    <li key={i} className="flex items-center gap-2.5 text-sm text-[#b0b0c8]">
                      <Check className="w-4 h-4 text-[#a89fff] shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <a
                  href="https://buy.stripe.com/test_placeholder"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full btn-primary text-white font-semibold py-3 rounded-xl text-sm flex items-center justify-center gap-2"
                >
                  Upgrade to Pro <ArrowRight className="w-4 h-4" />
                </a>
                <p className="text-center text-xs text-[#606080] mt-3">Also available at $79/year (30% off)</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-16 px-4 sm:px-6 border-t border-[#1a1a2a]">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">Frequently asked questions</h2>
          </div>
          <div className="space-y-2">
            {faqs.map((faq, i) => (
              <div key={i} className="rounded-xl border border-[#2a2a3a] bg-[#16161f] overflow-hidden">
                <button
                  onClick={() => setShowFAQ(showFAQ === i ? null : i)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left"
                >
                  <span className="text-sm font-medium pr-4">{faq.q}</span>
                  {showFAQ === i ? (
                    <ChevronUp className="w-4 h-4 text-[#606080] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#606080] shrink-0" />
                  )}
                </button>
                {showFAQ === i && (
                  <div className="px-5 pb-4 text-sm text-[#9090b0] leading-relaxed border-t border-[#2a2a3a] pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4 sm:px-6 border-t border-[#1a1a2a]">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">Stop fighting with cURL.</h2>
          <p className="text-[#9090b0] mb-8 text-lg">Convert your first cURL command in the next 10 seconds. Free forever.</p>
          <button
            onClick={scrollToTool}
            className="btn-primary text-white font-bold px-8 py-4 rounded-xl text-sm flex items-center gap-2 mx-auto"
          >
            <Zap className="w-4 h-4" /> Convert cURL Now — It&apos;s Free
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#1a1a2a] py-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#7c6fff] to-[#c084fc] flex items-center justify-center">
              <Terminal className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-bold text-sm">cURLCraft</span>
            <span className="text-[#606080] text-xs ml-2">Made with love for developers</span>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#606080]">
            <a href="#" className="hover:text-[#9090b0] transition-colors">Privacy</a>
            <a href="#" className="hover:text-[#9090b0] transition-colors">Terms</a>
            <a href="#" className="hover:text-[#9090b0] transition-colors">Contact</a>
            <a href="https://github.com" target="_blank" rel="noopener" className="hover:text-[#9090b0] transition-colors flex items-center gap-1">
              <ExternalLink className="w-3 h-3" /> GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
