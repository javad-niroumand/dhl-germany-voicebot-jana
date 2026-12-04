const TEST_SHIPMENTS = {
  "003404302811": {
    status: "In Zustellung (voraussichtlich heute)",
    detail: "Die Sendung wurde in das Zustellfahrzeug geladen. Eine Umleitung ist nicht mehr möglich.",
    nafo: false,
    plz: "54411",
  },
  "JJD000390016": {
    status: "In der Empfängerregion eingegangen",
    detail: "Ihr Paket ist regulär auf dem Weg in die Zustellung. Umleitung oder Ablageort sind noch möglich.",
    nafo: false,
    plz: "84030",
  },
  "825643754000": {
    status: "Scanabriss unterwegs (seit 6 Werktagen kein neuer Scan)",
    detail: "Ihr Paket ist vor 8 Tagen eingegangen. Sie können jetzt direkt mit Jana eine Nachforschung starten.",
    nafo: true,
    plz: "06188",
  },
  "003404325072": {
    status: "Als zugestellt markiert (Original-Empfänger)",
    detail: "Falls das Paket nicht auffindbar ist, unterstützt Jana Sie direkt bei der Nachforschung.",
    nafo: true,
    plz: "53119",
  },
  "003404348888": {
    status: "Am vereinbarten Ablageort zugestellt",
    detail: "Bitte prüfen Sie zuerst Ablageort, Umgebung und Nachbarn. Falls unauffindbar, starten Sie mit Jana eine Nachforschung.",
    nafo: true,
    plz: "59457",
  },
  "JJD014127000": {
    status: "Scanabriss unterwegs (seit 6 Werktagen kein neuer Scan)",
    detail: "Nachforschungsberechtigt – starten Sie direkt ein Gespräch mit Jana.",
    nafo: true,
    plz: "63110",
  },
  "506051112999": {
    status: "In der Empfängerregion eingegangen (Scan gestern)",
    detail: "Laufzeit überschritten, aber gestern noch gescannt (kein Scanabriss – aktuell keine Nachforschung nötig).",
    nafo: false,
    plz: "01458",
  },
  "476258741000": {
    status: "Elektronisch angekündigt (seit 6 Werktagen)",
    detail: "Bitte fragen Sie zunächst beim Absender nach oder starten Sie mit Jana eine Nachforschung.",
    nafo: true,
    plz: "67346",
  },
};

const CALC_PRODUCTS = {
  "2s": { name: "Päckchen S", price: "4,19 €", tracking: false, insurance: false },
  "2m": { name: "Päckchen M", price: "5,19 €", tracking: false, insurance: false },
  "2p": { name: "Paket 2 kg (online)", price: "6,19 €", tracking: true, insurance: true },
  "5": { name: "Paket 5 kg (Topseller)", price: "7,69 €", tracking: true, insurance: true },
  "10": { name: "Paket 10 kg", price: "10,49 €", tracking: true, insurance: true },
  "20": { name: "Paket 20 kg", price: "18,99 €", tracking: true, insurance: true },
};

const COGNIGY_SOCKET_HOST = "https://endpoint-trial.cognigy.ai";
const COGNIGY_WEBCHAT_TOKEN =
  "23ae0d6582dca8c74c5400b49420152d301a021f96695502acd158d1003a3d0c";
const COGNIGY_WEBCHAT_DEMO_URL =
  "https://webchat-trial.cognigy.ai/v3/23ae0d6582dca8c74c5400b49420152d301a021f96695502acd158d1003a3d0c";
const COGNIGY_WEBRTC_ENDPOINT =
  "https://endpoint-trial.cognigy.ai/a4dc04b86d96c85b2005084723ca6a13c7d04d92041098ba75d3a67126f5e46b";
const COGNIGY_WEBRTC_FALLBACK_URL =
  "https://static-trial.cognigy.ai/webrtc/?token=a4dc04b86d96c85b2005084723ca6a13c7d04d92041098ba75d3a67126f5e46b";

function createSessionId(prefix) {
  return prefix + "-" + Math.random().toString(36).slice(2, 10) + "-" + Date.now().toString(36);
}

function cleanBotText(raw) {
  if (!raw) return "";
  return String(raw)
    .replace(/<[^>]+>/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatSimpleMarkdown(str) {
  // Normalize prose glued onto the start or end of a Markdown table row
  let normalized = String(str || "")
    .replace(/\r\n/g, "\n")
    .replace(/([^\n|])\s+(\|[^\n]+\|\s*\n\s*\|[\s:|-]+\|)/g, "$1\n$2");

  const rawLines = normalized.split("\n");
  const lines = [];
  for (let i = 0; i < rawLines.length; i++) {
    const ln = rawLines[i];
    // Split trailing prose glued after the final closing pipe of a table row
    if (/^\s*\|.+\|\s+[^|\s][^|]*$/.test(ln)) {
      const lastPipe = ln.lastIndexOf("|");
      lines.push(ln.slice(0, lastPipe + 1));
      lines.push(ln.slice(lastPipe + 1).trim());
      continue;
    }
    lines.push(ln);
  }

  const formatInline = (text) =>
    escapeHtml(text)
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="jana-md-link">$1 ↗</a>')
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>")
      .replace(/`([^`]+)`/g, '<code class="jana-md-code">$1</code>')
      .replace(
        /(^|[\s(])(https?:\/\/[^\s<)]+)/g,
        '$1<a href="$2" target="_blank" rel="noopener noreferrer" class="jana-xapp-btn">Formular öffnen ↗</a>'
      );

  const isTableSep = (ln) => /^\s*\|?[\s:-]+\|[\s:|-]+\|?\s*$/.test(ln);
  const splitCells = (ln) =>
    ln
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((c) => c.trim());

  const out = [];
  let listTag = null;
  const closeList = () => {
    if (listTag) {
      out.push(`</${listTag}>`);
      listTag = null;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Markdown Table
    if (trimmed.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      closeList();
      const headers = splitCells(line);
      const sepCells = splitCells(lines[i + 1]);
      const aligns = sepCells.map((s) => {
        if (/^:-+:$/.test(s)) return "center";
        if (/^-+:$/.test(s)) return "right";
        return "left";
      });
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().includes("|") && !isTableSep(lines[i])) {
        rows.push(splitCells(lines[i]));
        i++;
      }
      i--; // step back for outer loop increment

      const thHtml = headers
        .map((h, idx) => `<th style="text-align:${aligns[idx] || "left"}">${formatInline(h)}</th>`)
        .join("");
      const tbHtml = rows
        .map(
          (r) =>
            "<tr>" +
            headers
              .map((_, idx) => `<td style="text-align:${aligns[idx] || "left"}">${formatInline(r[idx] || "")}</td>`)
              .join("") +
            "</tr>"
        )
        .join("");
      out.push(
        `<div class="jana-md-table-wrap"><table class="jana-md-table"><thead><tr>${thHtml}</tr></thead><tbody>${tbHtml}</tbody></table></div>`
      );
      continue;
    }

    // Headings
    const heading = line.match(/^\s*#{1,4}\s+(.+)$/);
    if (heading) {
      closeList();
      out.push(`<h4 class="jana-md-heading">${formatInline(heading[1])}</h4>`);
      continue;
    }

    // Unordered list
    const ulMatch = line.match(/^\s*[-*•]\s+(.+)$/);
    if (ulMatch) {
      if (listTag !== "ul") {
        closeList();
        out.push('<ul class="jana-md-list">');
        listTag = "ul";
      }
      out.push(`<li>${formatInline(ulMatch[1])}</li>`);
      continue;
    }

    // Ordered list
    const olMatch = line.match(/^\s*\d+\.\s+(.+)$/);
    if (olMatch) {
      if (listTag !== "ol") {
        closeList();
        out.push('<ol class="jana-md-list">');
        listTag = "ol";
      }
      out.push(`<li>${formatInline(olMatch[1])}</li>`);
      continue;
    }

    closeList();
    if (trimmed) {
      out.push(`<p class="jana-md-p">${formatInline(trimmed)}</p>`);
    }
  }

  closeList();
  return out.join("");
}

document.addEventListener("DOMContentLoaded", () => {
  const launcher = document.getElementById("janaLauncher");
  const drawer = document.getElementById("janaDrawer");
  const closeBtn = document.getElementById("janaCloseBtn");
  const externalLink = document.getElementById("janaExternalLink");
  const statusTextEl = document.getElementById("janaStatusText");
  const statusDotEl = document.getElementById("janaStatusDot");
  const headAvatarEl = document.getElementById("janaHeadAvatar");
  const studioTitleEl = document.getElementById("janaStudioTitle");

  // Mode tabs & panels
  const tabChat = document.getElementById("janaTabChat");
  const tabVoice = document.getElementById("janaTabVoice");
  const chatPanel = document.getElementById("janaChatPanel");
  const voicePanel = document.getElementById("janaVoicePanel");
  const switchToVoiceBtn = document.getElementById("janaSwitchToVoiceBtn");

  // Chat elements
  const chatMessagesEl = document.getElementById("janaChatMessages");
  const chatStartersEl = document.getElementById("janaChatStarters");
  const typingEl = document.getElementById("janaTypingIndicator");
  const chatForm = document.getElementById("janaChatForm");
  const chatInput = document.getElementById("janaChatInput");

  // Voice elements
  const mountEl = document.getElementById("janaWebrtcMount");
  const loaderEl = document.getElementById("janaStageLoader");
  const copyHintEl = document.getElementById("janaCopyHint");

  // Embedded xApp Modal elements (WebRTC Live flow)
  const xappModal = document.getElementById("janaXappModal");
  const xappBackdrop = document.getElementById("janaXappBackdrop");
  const xappCloseBtn = document.getElementById("janaXappCloseBtn");
  const xappIframe = document.getElementById("janaXappIframe");
  const xappExternalLink = document.getElementById("janaXappExternalLink");
  const xappTitleEl = document.getElementById("janaXappTitle");
  const faqSideContentEl = document.getElementById("janaFaqSideContent");

  function openLiveFlowModal(url, title) {
    if (!url || !xappModal || !xappIframe) return;
    if (faqSideContentEl) faqSideContentEl.hidden = true;
    xappIframe.hidden = false;
    xappIframe.src = url;
    if (xappExternalLink) xappExternalLink.href = url;
    if (xappTitleEl) xappTitleEl.textContent = title || "DHL Live-Sendungsverfolgung";
    xappModal.hidden = false;
    if (drawer) drawer.classList.add("is-xapp-open");
  }

  function openFaqSidePanel(meta) {
    if (!xappModal || !faqSideContentEl || !meta) return;
    if (xappIframe) {
      xappIframe.hidden = true;
      xappIframe.src = "about:blank";
    }
    const targetUrl = meta.url || "https://www.dhl.de";
    if (xappExternalLink) xappExternalLink.href = targetUrl;
    if (xappTitleEl) xappTitleEl.textContent = meta.title || "DHL Service-Info";

    const rawImg = meta.imageUrl || meta.image || "";
    const imgHtml = rawImg
      ? `<img src="${escapeHtml(rawImg)}" alt="${escapeHtml(meta.title || "DHL")}" class="jana-faq-side-img" onerror="this.onerror=null;this.src='./images/dhl-quittung-sendungsnummer.jpg';" />`
      : "";
    faqSideContentEl.innerHTML = `
      ${imgHtml}
      <span class="jana-meta-kicker">DHL SERVICE-INFO</span>
      <h4>${escapeHtml(meta.title || "DHL Information")}</h4>
      ${meta.description ? `<p>${escapeHtml(meta.description)}</p>` : ""}
      <a href="${escapeHtml(targetUrl)}" target="_blank" rel="noopener noreferrer" class="jana-xapp-btn">${escapeHtml(meta.ctaLabel || "Mehr auf DHL.de erfahren ↗")}</a>
    `;
    faqSideContentEl.hidden = false;
    xappModal.hidden = false;
    if (drawer) drawer.classList.add("is-xapp-open");
  }

  function closeLiveFlowModal() {
    if (!xappModal || !xappIframe) return;
    xappModal.hidden = true;
    xappIframe.src = "about:blank";
    if (faqSideContentEl) faqSideContentEl.hidden = true;
    if (drawer) drawer.classList.remove("is-xapp-open");
  }

  if (xappCloseBtn) xappCloseBtn.addEventListener("click", closeLiveFlowModal);
  if (xappBackdrop) xappBackdrop.addEventListener("click", closeLiveFlowModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && xappModal && !xappModal.hidden) {
      closeLiveFlowModal();
    }
  });

  let activeMode = "chat";
  let webrtcInitialized = false;
  let webrtcInitializing = false;

  // Socket.IO Webchat state
  let socket = null;
  let socketConnected = false;
  let chatAutoStarted = false;
  let turnTextParts = [];
  let turnQuickReplies = [];
  let turnFlushTimer = null;
  const pendingMessages = [];
  const chatUserId = createSessionId("dhl-user");
  const chatSessionId = createSessionId("dhl-chat");

  let activeStream = null;

  function appendStreamChunk(chunkText, quickReplies) {
    if (!chatMessagesEl || !chunkText) return;
    const isAgatheHandover =
      activeStream && /^Grüß Sie,\s*mein Name ist Agathe\b/i.test(chunkText);
    if (isAgatheHandover) {
      finalizeActiveStream(true);
    }

    if (!activeStream) {
      const row = document.createElement("div");
      row.className = "jana-msg-row is-bot";
      row.innerHTML = `
        <img src="./images/marie-avatar.jpg" alt="Marie" class="jana-msg-avatar" />
        <div class="jana-bubble"></div>
      `;
      chatMessagesEl.appendChild(row);
      const bubbleEl = row.querySelector(".jana-bubble");
      const tokens = String(chunkText).split(/(\s+)/).filter(Boolean);
      activeStream = {
        row,
        bubbleEl,
        fullText: chunkText,
        tokens,
        idx: 0,
        built: "",
        timer: null,
        quickReplies: Array.isArray(quickReplies) ? quickReplies.slice() : [],
        finalized: false,
      };
      tickActiveStream();
      return;
    }

    const prev = activeStream.fullText;
    const sep =
      /^(\s*[|#*•-]|\s*\d+\.)/.test(chunkText) || /\|\s*$/.test(prev) || /:\s*$/.test(prev)
        ? "\n"
        : " ";
    activeStream.fullText = (prev + sep + chunkText)
      .replace(/[ \t]+([.,!?])/g, "$1")
      .trim();
    const newTokens = (sep + chunkText).split(/(\s+)/).filter(Boolean);
    activeStream.tokens.push(...newTokens);
    if (Array.isArray(quickReplies) && quickReplies.length > 0) {
      activeStream.quickReplies.push(...quickReplies);
    }
    if (!activeStream.timer) {
      tickActiveStream();
    }
  }

  function finishActiveStream(stream) {
    if (!stream) return;
    if (stream.timer) {
      clearTimeout(stream.timer);
      stream.timer = null;
    }
    stream.bubbleEl.innerHTML = formatSimpleMarkdown(stream.fullText);
    stream.row.querySelectorAll("a.jana-xapp-btn").forEach((link) => {
      link.addEventListener("click", (e) => {
        const href = link.getAttribute("href");
        if (href) {
          e.preventDefault();
          openLiveFlowModal(href, "DHL Schadensmeldung & Foto-Upload");
        }
      });
    });
    if (stream.quickReplies.length > 0) {
      const qrWrap = document.createElement("div");
      qrWrap.className = "jana-msg-quick-replies";
      stream.quickReplies.forEach((qr) => {
        const title = qr.title || qr.text || qr.payload;
        const payload = qr.payload || title;
        if (!title) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "jana-qr-btn";
        btn.textContent = title;
        btn.addEventListener("click", () => {
          qrWrap.remove();
          sendChatMessage(title, payload);
        });
        qrWrap.appendChild(btn);
      });
      chatMessagesEl.appendChild(qrWrap);
    }
    if (typeof window.__a11ySpeak === "function") {
      window.__a11ySpeak(stream.fullText);
    }
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
    if (activeStream === stream) {
      activeStream = null;
    }
  }

  function tickActiveStream() {
    const stream = activeStream;
    if (!stream) return;
    if (stream.idx >= stream.tokens.length) {
      stream.timer = null;
      if (stream.finalized) {
        finishActiveStream(stream);
      }
      return;
    }
    stream.built += stream.tokens[stream.idx++];
    if (stream.idx < stream.tokens.length && /^\s+$/.test(stream.tokens[stream.idx])) {
      stream.built += stream.tokens[stream.idx++];
    }
    stream.bubbleEl.innerHTML = formatSimpleMarkdown(stream.built);
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
    stream.timer = setTimeout(tickActiveStream, 55);
  }

  function finalizeActiveStream(immediate) {
    if (!activeStream) return;
    activeStream.finalized = true;
    if (immediate || (!activeStream.timer && activeStream.idx >= activeStream.tokens.length)) {
      finishActiveStream(activeStream);
    }
  }

  function flushTurnBubble() {
    finalizeActiveStream(false);
  }

  function setStatus(text, isLive) {
    if (statusTextEl) {
      statusTextEl.innerHTML = `<span>${escapeHtml(text)}</span>`;
    }
    if (statusDotEl) {
      statusDotEl.classList.toggle("is-live", Boolean(isLive));
    }
  }

  function appendChatMessage(sender, text, quickReplies) {
    if (!chatMessagesEl || !text) return;
    const row = document.createElement("div");
    row.className = "jana-msg-row " + (sender === "user" ? "is-user" : "is-bot");

    if (sender === "bot") {
      row.innerHTML = `
        <img src="./images/marie-avatar.jpg" alt="Marie" class="jana-msg-avatar" />
        <div class="jana-bubble">${formatSimpleMarkdown(text)}</div>
      `;
      row.querySelectorAll("a.jana-xapp-btn").forEach((link) => {
        link.addEventListener("click", (e) => {
          const href = link.getAttribute("href");
          if (href) {
            e.preventDefault();
            openLiveFlowModal(href, "DHL Schadensmeldung & Foto-Upload");
          }
        });
      });
    } else {
      row.innerHTML = `<div class="jana-bubble">${escapeHtml(text)}</div>`;
    }
    chatMessagesEl.appendChild(row);

    if (Array.isArray(quickReplies) && quickReplies.length > 0) {
      const qrWrap = document.createElement("div");
      qrWrap.className = "jana-msg-quick-replies";
      quickReplies.forEach((qr) => {
        const title = qr.title || qr.text || qr.payload;
        const payload = qr.payload || title;
        if (!title) return;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "jana-qr-btn";
        btn.textContent = title;
        btn.addEventListener("click", () => {
          qrWrap.remove();
          sendChatMessage(title, payload);
        });
        qrWrap.appendChild(btn);
      });
      chatMessagesEl.appendChild(qrWrap);
    }

    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
  }

  function appendMetadataCard(meta) {
    if (!chatMessagesEl || !meta || (!meta.url && !meta.title)) return;
    const row = document.createElement("div");
    row.className = "jana-msg-row is-bot";
    const imgHtml = meta.imageUrl
      ? `<img src="${escapeHtml(meta.imageUrl)}" alt="${escapeHtml(meta.title || "DHL")}" class="jana-meta-img" loading="lazy" />`
      : "";
    const linkHtml = meta.url
      ? `<a href="${escapeHtml(meta.url)}" target="_blank" rel="noopener noreferrer" class="jana-xapp-btn">${escapeHtml(meta.ctaLabel || "Mehr auf DHL.de erfahren ↗")}</a>`
      : "";
    row.innerHTML = `
      <img src="./images/jana-avatar.jpg" alt="Jana" class="jana-msg-avatar" />
      <div class="jana-meta-card">
        ${imgHtml}
        <div class="jana-meta-body">
          <span class="jana-meta-kicker">DHL SERVICE-INFO</span>
          <h4>${escapeHtml(meta.title || "DHL Information")}</h4>
          ${meta.description ? `<p>${escapeHtml(meta.description)}</p>` : ""}
          ${linkHtml}
        </div>
      </div>
    `;
    chatMessagesEl.appendChild(row);
    const btn = row.querySelector(".jana-xapp-btn");
    if (btn && meta.url) {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        openLiveFlowModal(meta.url);
      });
    }
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
  }

  function setTyping(visible) {
    if (typingEl) typingEl.hidden = !visible;
    if (visible && chatMessagesEl) {
      chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
    }
  }

  function ensureWebchatSocket() {
    if (socket) return;
    if (typeof window.io !== "function") {
      appendChatMessage(
        "bot",
        "Die Chat-Verbindung wird geladen – alternativ können Sie den Vollbild-Webchat oben rechts öffnen."
      );
      return;
    }

    setStatus("Verbinde mit DHL Webchat…", false);
    socket = window.io(COGNIGY_SOCKET_HOST, {
      transports: ["websocket", "polling"],
      reconnectionAttempts: 5,
      query: {
        urlToken: COGNIGY_WEBCHAT_TOKEN,
        userId: chatUserId,
        sessionId: chatSessionId,
      },
    });

    socket.on("connect", () => {
      socketConnected = true;
      if (activeMode === "chat") {
        setStatus("Online · Verbunden mit DHL Webchat", false);
      }
      if (!chatAutoStarted && pendingMessages.length === 0) {
        chatAutoStarted = true;
        setTyping(true);
        emitCognigyInput("Hallo", { autoStart: true });
      }
      while (pendingMessages.length > 0) {
        chatAutoStarted = true;
        const item = pendingMessages.shift();
        emitCognigyInput(item.text, item.data);
      }
    });

    socket.on("typingStatus", (payload) => {
      if (payload && payload.status === "typingOn") {
        setTyping(true);
      } else if (payload && payload.status === "typingOff") {
        setTyping(false);
      }
    });

    socket.on("output", (payload) => {
      setTyping(false);
      const data = payload && payload.data ? payload.data : payload;
      const rawText = data && data.text ? data.text : "";
      const cleaned = cleanBotText(rawText);

      // Extract optional Cognigy Webchat quick replies
      let quickReplies = [];
      const cog = data && data.data && data.data._cognigy && data.data._cognigy._default;
      if (cog && cog._quickReplies && Array.isArray(cog._quickReplies.quickReplies)) {
        quickReplies = cog._quickReplies.quickReplies;
      }

      if (cleaned) {
        appendStreamChunk(cleaned, quickReplies);
      }

      const dhlMeta = data && data.data && data.data.dhlMetadata;
      if (dhlMeta) {
        if (dhlMeta.action === "faq_info" || dhlMeta.imageUrl || dhlMeta.image) {
          openFaqSidePanel(dhlMeta);
        } else {
          appendMetadataCard(dhlMeta);
          if (
            dhlMeta.url &&
            (dhlMeta.action === "claim" ||
              (dhlMeta.title && dhlMeta.title.includes("Live-Sendungsverfolgung")))
          ) {
            openLiveFlowModal(
              dhlMeta.url,
              dhlMeta.action === "claim" ? "DHL Schadensmeldung & Foto-Upload" : dhlMeta.title
            );
          }
        }
      }

      const xappData = data && data.data && data.data._cognigy && data.data._cognigy._app;
      if (xappData && xappData.url && (!dhlMeta || !dhlMeta.url)) {
        const streamText = (activeStream && activeStream.fullText) || cleaned || "";
        const isClaim = /schaden|formular|foto/i.test(streamText);
        openLiveFlowModal(
          xappData.url,
          isClaim ? "DHL Schadensmeldung & Foto-Upload" : "DHL Live-Sendungsverfolgung"
        );
      } else if (cleaned && /https:\/\/static-trial\.cognigy\.ai\?token=/i.test(cleaned)) {
        const match = cleaned.match(/https:\/\/static-trial\.cognigy\.ai\?token=[^\s<]+/i);
        if (match) {
          openLiveFlowModal(match[0], "DHL Schadensmeldung & Foto-Upload");
        }
      }
    });

    socket.on("finalPing", () => {
      flushTurnBubble();
      setTyping(false);
    });

    socket.on("exception", () => {
      setTyping(false);
      appendChatMessage(
        "bot",
        "Entschuldigung, die Verbindung wurde kurz unterbrochen. Bitte versuchen Sie es noch einmal."
      );
    });

    socket.on("disconnect", () => {
      socketConnected = false;
    });
  }

  function emitCognigyInput(text, data) {
    if (!socket) return;
    socket.emit("processInput", {
      URLToken: COGNIGY_WEBCHAT_TOKEN,
      userId: chatUserId,
      sessionId: chatSessionId,
      text: text || "",
      data: data || {},
      source: "device",
    });
  }

  function sendChatMessage(displayText, payloadText) {
    const cleanText = String(displayText || "").trim();
    if (!cleanText) return;
    if (chatStartersEl) chatStartersEl.hidden = true;

    appendChatMessage("user", cleanText);
    setTyping(true);
    ensureWebchatSocket();

    const outbound = payloadText || cleanText;
    if (socket && socketConnected) {
      emitCognigyInput(outbound, {});
    } else {
      pendingMessages.push({ text: outbound, data: {} });
    }
  }

  let eqAnimFrame = null;
  let eqAudioCtx = null;
  let eqAnalyser = null;
  let eqBoundAudioEl = null;
  let smoothedVoiceLevel = 0;
  let lastBotMsgCount = 0;
  let agentSpeechBurstUntil = 0;

  function buildWaveCanvas() {
    const canvas = document.createElement("canvas");
    canvas.className = "jana-wave-canvas";
    canvas.setAttribute("aria-hidden", "true");
    return canvas;
  }

  function tryBindRemoteAudioAnalyser() {
    const audios = document.querySelectorAll("audio");
    for (const audio of audios) {
      if (audio.srcObject && audio !== eqBoundAudioEl) {
        try {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!eqAudioCtx) eqAudioCtx = new AudioCtx();
          if (eqAudioCtx.state === "suspended") eqAudioCtx.resume().catch(() => {});
          const src = eqAudioCtx.createMediaStreamSource(audio.srcObject);
          eqAnalyser = eqAudioCtx.createAnalyser();
          eqAnalyser.fftSize = 128;
          eqAnalyser.smoothingTimeConstant = 0.72;
          src.connect(eqAnalyser);
          eqBoundAudioEl = audio;
          return true;
        } catch {
          // Ignore if stream cannot be tapped
        }
      }
    }
    return Boolean(eqAnalyser);
  }

  function sampleCognigyCanvasActivity(waveOrb) {
    const canvas = waveOrb.querySelector("canvas:not(.jana-wave-canvas)");
    if (!canvas || !canvas.width || !canvas.height) return 0;
    try {
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return 0;
      const w = canvas.width;
      const h = canvas.height;
      const stripH = Math.max(4, Math.floor(h * 0.34));
      const topStrip = ctx.getImageData(0, 2, w, stripH).data;
      let lit = 0;
      for (let i = 3; i < topStrip.length; i += 4) {
        if (topStrip[i] > 24) lit++;
      }
      return Math.min(1, lit / 40);
    } catch {
      return 0;
    }
  }

  function drawWaveRibbon(canvas, level, time) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width * dpr));
    const h = Math.max(100, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);
    const midY = h * 0.5;
    const ampBase = (0.04 + level * 0.36) * h;

    const ribbons = [
      { freq: 0.014, speed: 0.0038, phase: 0.0, scale: 1.0,  color: "rgba(255, 204, 0, 0.85)", width: 2.4 * dpr },
      { freq: 0.019, speed: -0.0031, phase: 1.8, scale: 0.78, color: "rgba(212, 5, 17, 0.75)",  width: 2.0 * dpr },
      { freq: 0.025, speed: 0.0046, phase: 3.4, scale: 0.55, color: "rgba(255, 232, 128, 0.72)", width: 1.5 * dpr },
    ];

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (const r of ribbons) {
      ctx.beginPath();
      const step = 3 * dpr;
      for (let x = 0; x <= w; x += step) {
        const nx = (x / w) * 2 - 1;
        // Gaussian envelope so the wave tapers smoothly at left & right edges
        const env = Math.exp(-3.2 * nx * nx);
        const y =
          midY +
          Math.sin(x * (r.freq / dpr) + time * r.speed + r.phase) *
            Math.cos(x * (r.freq * 0.45 / dpr) - time * r.speed * 0.6) *
            ampBase *
            r.scale *
            env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width;
      ctx.lineCap = "round";
      ctx.stroke();
    }
    ctx.restore();
  }

  function startRadialEqLoop(container) {
    if (eqAnimFrame) return;
    const freqData = new Uint8Array(64);

    function tick(now) {
      const waveOrb = container.querySelector(".webrtc_widget_audio_wave");
      const waveCanvas = waveOrb && waveOrb.querySelector(".jana-wave-canvas");
      if (!waveOrb) {
        eqAnimFrame = null;
        return;
      }

      tryBindRemoteAudioAnalyser();

      let speakingLevel = 0;
      if (eqAnalyser) {
        eqAnalyser.getByteFrequencyData(freqData);
        let sum = 0;
        for (let i = 1; i < 28; i++) sum += freqData[i];
        const avg = sum / (27 * 255);
        if (avg > 0.025) {
          speakingLevel = Math.min(1, avg * 2.6);
        }
      }

      if (speakingLevel < 0.05) {
        const canvasLevel = sampleCognigyCanvasActivity(waveOrb);
        if (canvasLevel > 0.05) {
          speakingLevel = canvasLevel;
        }
      }

      // Guaranteed visual voice reaction when Jana's new transcript bubble arrives
      if (speakingLevel < 0.05 && Date.now() < agentSpeechBurstUntil) {
        const mod = 0.55 + 0.45 * Math.sin(now * 0.011) * Math.cos(now * 0.006);
        speakingLevel = 0.45 + 0.45 * Math.abs(mod);
      }

      smoothedVoiceLevel += (speakingLevel - smoothedVoiceLevel) * (speakingLevel > 0.05 ? 0.28 : 0.14);
      const isSpeaking = smoothedVoiceLevel > 0.05;
      waveOrb.classList.toggle("is-speaking", isSpeaking);
      waveOrb.style.setProperty("--voice-level", smoothedVoiceLevel.toFixed(3));

      if (waveCanvas) {
        drawWaveRibbon(waveCanvas, smoothedVoiceLevel, now);
      }

      eqAnimFrame = requestAnimationFrame(tick);
    }

    eqAnimFrame = requestAnimationFrame(tick);
  }

  function syncVoiceAvatar(container) {
    // Idle avatar circle
    const avatarBox = container.querySelector(".webrtc_widget_avatar, .webrtc_widget_avatar_default");
    if (avatarBox && !avatarBox.querySelector(".jana-webrtc-avatar-img")) {
      const img = document.createElement("img");
      img.src = "./images/jana-avatar.jpg";
      img.alt = "Jana – DHL Assistentin";
      img.className = "jana-webrtc-avatar-img";
      avatarBox.appendChild(img);
    }

    // Active-call portrait + 60fps Siri/ChatGPT wave ribbon canvas
    const waveOrb = container.querySelector(".webrtc_widget_audio_wave");
    if (waveOrb) {
      if (!waveOrb.querySelector(".jana-wave-canvas")) {
        waveOrb.prepend(buildWaveCanvas());
      }
      if (!waveOrb.querySelector(".jana-orb-avatar-img")) {
        const orbImg = document.createElement("img");
        orbImg.src = "./images/jana-avatar.jpg";
        orbImg.alt = "Jana spricht";
        orbImg.className = "jana-orb-avatar-img";
        waveOrb.prepend(orbImg);
      }
      startRadialEqLoop(container);
    }

    // Move controls dock (.webrtc_widget_call_controls_container) to the BOTTOM, below captions, and place timer inside it
    const controlsDock = container.querySelector(".webrtc_widget_call_controls_container");
    const durationEl = container.querySelector(".webrtc_widget_call_duration");
    const endBtn = container.querySelector(".webrtc_widget_end_call_button");
    if (controlsDock && durationEl && durationEl.parentElement !== controlsDock) {
      if (endBtn && endBtn.parentElement === controlsDock) {
        controlsDock.insertBefore(durationEl, endBtn);
      } else {
        controlsDock.appendChild(durationEl);
      }
    }

    // Order: [Wave + Portrait] -> [Borderless Captions] -> [Bottom Control Dock]
    const transcriptWrapper = container.querySelector(".webrtc_widget_transcript_wrapper");
    const contentContainer = container.querySelector(".webrtc_widget_content_container");
    if (transcriptWrapper && contentContainer && controlsDock) {
      contentContainer.parentElement.style.display = "flex";
      contentContainer.parentElement.style.flexDirection = "column";
      contentContainer.style.order = "1";
      transcriptWrapper.style.order = "2";
      // Move controlsDock out to the main container so it sits cleanly anchored BELOW the captions
      if (controlsDock.parentElement !== contentContainer.parentElement) {
        contentContainer.parentElement.appendChild(controlsDock);
      }
      controlsDock.style.order = "90";
    }
  }

  function autoScrollVoiceTranscript(container) {
    const botMsgs = container.querySelectorAll(".webrtc_transcript_message:not(.webrtc_transcript_message_user)");
    if (botMsgs.length > lastBotMsgCount) {
      lastBotMsgCount = botMsgs.length;
      const latestText = (botMsgs[botMsgs.length - 1].textContent || "").trim();
      const durationMs = Math.min(8000, Math.max(2400, latestText.length * 65));
      agentSpeechBurstUntil = Date.now() + durationMs;
    }
    const wrapper = container.querySelector(".webrtc_widget_transcript_wrapper");
    if (!wrapper) return;
    requestAnimationFrame(() => {
      wrapper.scrollTop = wrapper.scrollHeight;
    });
  }

  function observeCallState(container) {
    syncVoiceAvatar(container);
    autoScrollVoiceTranscript(container);
    const observer = new MutationObserver(() => {
      syncVoiceAvatar(container);
      autoScrollVoiceTranscript(container);
      const calling = Boolean(
        container.querySelector(".webrtc_widget_content_container_calling, .webrtc_widget_end_call_button")
      );
      if (activeMode === "voice") {
        setStatus(
          calling ? "Live verbunden · Spricht mit Jana" : "Bereit · Natürliche Sprachassistenz",
          calling
        );
      }
    });
    observer.observe(container, { childList: true, subtree: true, characterData: true, attributes: true });
  }

  async function mountNativeWebRTC() {
    if (webrtcInitialized || webrtcInitializing) return;
    webrtcInitializing = true;

    const deadline = Date.now() + 4000;
    while (typeof window.initWebRTCWidget !== "function" && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 120));
    }

    if (typeof window.initWebRTCWidget !== "function") {
      webrtcInitializing = false;
      if (loaderEl) {
        loaderEl.innerHTML = `
          <div class="jana-stage-fallback">
            <p>Die Voice-Engine konnte im Fenster nicht geladen werden.</p>
            <a href="${COGNIGY_WEBRTC_FALLBACK_URL}" target="_blank" rel="noopener noreferrer" class="btn-dhl-red">
              Direkt mit Jana sprechen ↗
            </a>
          </div>
        `;
      }
      return;
    }

    try {
      const widget = await window.initWebRTCWidget(COGNIGY_WEBRTC_ENDPOINT, {});
      if (widget && typeof widget.on === "function") {
        widget.on("session", (session) => {
          if (!session || typeof session.on !== "function") return;
          session.on("newInfo", (ev) => {
            try {
              const rawBody = (ev && ev.info && ev.info.body) || (ev && ev.body) || "";
              const parsed = typeof rawBody === "string" ? JSON.parse(rawBody) : rawBody;
              const payload = (parsed && parsed.data) || parsed;
              if (payload && payload.url && (payload.action === "Live flow" || payload.action === "claim")) {
                const title = payload.action === "claim"
                  ? "DHL Schadensmeldung & Foto-Upload"
                  : "DHL Live-Sendungsverfolgung";
                openLiveFlowModal(payload.url, title);
              } else if (payload && (payload.action === "faq_info" || payload.dhlMetadata)) {
                openFaqSidePanel(payload.dhlMetadata || payload);
              }
            } catch {
              // Ignore non-JSON SIP INFO frames
            }
          });
        });
      }
      let wrapper = null;
      for (let i = 0; i < 25; i++) {
        wrapper = document.querySelector(".webrtc_widget_outer_wrapper");
        if (wrapper) break;
        await new Promise((r) => setTimeout(r, 100));
      }

      if (wrapper && mountEl) {
        const host = wrapper.parentElement;
        if (host && host !== mountEl && host.parentElement === document.body) {
          mountEl.appendChild(host);
        } else {
          mountEl.appendChild(wrapper);
        }
        if (loaderEl) loaderEl.hidden = true;
        observeCallState(mountEl);
        webrtcInitialized = true;
      }
    } catch {
      if (loaderEl) {
        loaderEl.innerHTML = `
          <div class="jana-stage-fallback">
            <p>Verbindung zur Voice-Engine unterbrochen.</p>
            <a href="${COGNIGY_WEBRTC_FALLBACK_URL}" target="_blank" rel="noopener noreferrer" class="btn-dhl-red">
              Im Vollbild starten ↗
            </a>
          </div>
        `;
      }
    } finally {
      webrtcInitializing = false;
    }
  }

  function setMode(mode) {
    activeMode = mode === "voice" ? "voice" : "chat";
    const isChat = activeMode === "chat";

    tabChat.classList.toggle("is-active", isChat);
    tabChat.setAttribute("aria-selected", String(isChat));
    tabVoice.classList.toggle("is-active", !isChat);
    tabVoice.setAttribute("aria-selected", String(!isChat));

    chatPanel.hidden = !isChat;
    voicePanel.hidden = isChat;

    if (externalLink) {
      externalLink.href = isChat ? COGNIGY_WEBCHAT_DEMO_URL : COGNIGY_WEBRTC_FALLBACK_URL;
      externalLink.title = isChat ? "Webchat im Vollbild öffnen" : "Sprach-WebRTC im Vollbild öffnen";
    }

    if (isChat) {
      if (studioTitleEl) studioTitleEl.textContent = "Marie";
      if (headAvatarEl) {
        headAvatarEl.src = "./images/marie-avatar.jpg";
        headAvatarEl.alt = "Marie – DHL Assistentin";
      }
      setStatus(socketConnected ? "Online · Chat mit Marie" : "Online · Chat mit Marie", false);
      ensureWebchatSocket();
      setTimeout(() => chatInput && chatInput.focus(), 60);
    } else {
      if (studioTitleEl) studioTitleEl.textContent = "Jana";
      if (headAvatarEl) {
        headAvatarEl.src = "./images/jana-avatar.jpg";
        headAvatarEl.alt = "Jana – DHL Assistentin";
      }
      setStatus("Bereit · Sprachassistenz mit Jana", false);
      mountNativeWebRTC();
    }
  }

  function openJanaWidget(preferredMode, prefillPrompt) {
    drawer.hidden = false;
    launcher.hidden = true;
    launcher.setAttribute("aria-expanded", "true");
    setMode(preferredMode || activeMode || "chat");
    if (prefillPrompt && activeMode === "chat") {
      sendChatMessage(prefillPrompt);
    }
  }

  function closeJanaWidget() {
    drawer.hidden = true;
    launcher.hidden = false;
    launcher.setAttribute("aria-expanded", "false");
    launcher.focus();
  }

  launcher.addEventListener("click", () => openJanaWidget("chat"));
  closeBtn.addEventListener("click", closeJanaWidget);
  tabChat.addEventListener("click", () => setMode("chat"));
  tabVoice.addEventListener("click", () => setMode("voice"));
  if (switchToVoiceBtn) {
    switchToVoiceBtn.addEventListener("click", () => setMode("voice"));
  }

  document.querySelectorAll("[data-open-jana], #openJanaHeaderBtn").forEach((el) => {
    el.addEventListener("click", () => openJanaWidget("chat"));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !drawer.hidden && (!xappModal || xappModal.hidden)) {
      closeJanaWidget();
    }
  });

  // Chat composer submit
  if (chatForm) {
    chatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = chatInput.value.trim();
      if (!val) return;
      chatInput.value = "";
      sendChatMessage(val);
    });
  }

  // Chat starter buttons
  document.querySelectorAll(".jana-starter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const prompt = btn.dataset.prompt;
      if (prompt) sendChatMessage(prompt);
    });
  });

  // Quick copy chips inside Voice panel
  document.querySelectorAll(".jana-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const code = chip.dataset.copy;
      if (navigator.clipboard && code) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      if (copyHintEl) {
        copyHintEl.textContent = "Kopiert: " + code + " ✓";
        copyHintEl.classList.add("is-copied");
        setTimeout(() => {
          copyHintEl.textContent = "Klick kopiert";
          copyHintEl.classList.remove("is-copied");
        }, 1800);
      }
    });
  });

  // Tracking form & sample pills
  const trackingForm = document.getElementById("trackingForm");
  const trackingInput = document.getElementById("trackingInput");
  const trackingResult = document.getElementById("trackingResult");

  function renderTracking(rawValue) {
    const clean = String(rawValue || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!clean) return;
    const hit = TEST_SHIPMENTS[clean];
    if (hit) {
      trackingResult.innerHTML = `
        <div>
          <span class="tr-badge ${hit.nafo ? "is-nafo" : "is-ok"}">
            ${hit.nafo ? "Nachforschungsberechtigt · PLZ " + hit.plz : "Aktueller Sendungsstatus"}
          </span>
          <h3 class="tr-title">${clean} — ${hit.status}</h3>
          <p class="tr-desc">${hit.detail}</p>
        </div>
        <button type="button" class="btn-dhl-red" id="trOpenJanaBtn">Mit Jana besprechen</button>
      `;
    } else {
      trackingResult.innerHTML = `
        <div>
          <span class="tr-badge is-nafo">Sendungsnummer nicht in Testdaten</span>
          <h3 class="tr-title">${clean} — Keine Sendung gefunden</h3>
          <p class="tr-desc">Unsere Sprachassistentin Jana verbindet Sie bei unbekannten Sendungsnummern direkt mit unserem Team.</p>
        </div>
        <button type="button" class="btn-dhl-red" id="trOpenJanaBtn">Jana anrufen</button>
      `;
    }
    trackingResult.hidden = false;
    const btn = document.getElementById("trOpenJanaBtn");
    if (btn) btn.addEventListener("click", openJanaWidget);
  }

  trackingForm.addEventListener("submit", (e) => {
    e.preventDefault();
    renderTracking(trackingInput.value);
  });

  document.querySelectorAll(".sample-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      trackingInput.value = pill.dataset.track;
      renderTracking(pill.dataset.track);
    });
  });

  // Header search button focuses tracking input
  const headerSearchBtn = document.getElementById("headerSearchBtn");
  if (headerSearchBtn) {
    headerSearchBtn.addEventListener("click", () => {
      trackingInput.focus();
      trackingInput.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  // Interactive Postage Calculator
  const calcWeight = document.getElementById("calcWeight");
  const calcCountry = document.getElementById("calcCountry");
  const calcProductName = document.getElementById("calcProductName");
  const calcPrice = document.getElementById("calcPrice");
  const calcDuration = document.getElementById("calcDuration");
  const calcBadges = document.getElementById("calcBadges");
  const calcBuyBtn = document.getElementById("calcBuyBtn");

  function updateCalc() {
    const p = CALC_PRODUCTS[calcWeight.value] || CALC_PRODUCTS["2s"];
    const isEU = calcCountry.value === "EU";
    const displayPrice = isEU ? (p.tracking ? "14,49 €" : "10,49 €") : p.price;
    calcProductName.textContent = isEU ? p.name + " International" : p.name;
    calcPrice.textContent = displayPrice;
    calcDuration.textContent = isEU
      ? "Laufzeit in der Regel 3–5 Werktage"
      : "Laufzeit in der Regel 1–2 Werktage";
    calcBadges.innerHTML = `
      <span class="${p.insurance ? "feat-yes" : "feat-no"}">${p.insurance ? "Haftung bis 500 €" : "Haftung"}</span>
      <span class="${p.tracking ? "feat-yes" : "feat-no"}">Sendungsverfolgung</span>
    `;
    calcBuyBtn.textContent = `Jetzt kaufen (${displayPrice})`;
  }

  calcWeight.addEventListener("change", updateCalc);
  calcCountry.addEventListener("change", updateCalc);
  calcBuyBtn.addEventListener("click", openJanaWidget);

  // =========================================================================
  // WCAG 2.1 AA BARRIEREFREIHEIT CONTROLLER
  // =========================================================================
  const a11yToggleBtn = document.getElementById("a11yToggleBtn");
  const a11yPanel = document.getElementById("a11yPanel");
  const a11yCloseBtn = document.getElementById("a11yCloseBtn");
  const a11yFontDec = document.getElementById("a11yFontDec");
  const a11yFontInc = document.getElementById("a11yFontInc");
  const a11yFontVal = document.getElementById("a11yFontVal");
  const a11yResetBtn = document.getElementById("a11yResetBtn");
  const a11yLive = document.getElementById("a11yLiveRegion");
  const A11Y_KEY = "dhl_wcag_prefs_v1";

  const a11yState = { font: 0, contrast: false, readable: false, focus: false, motion: false, tts: false };
  try {
    const saved = JSON.parse(localStorage.getItem(A11Y_KEY) || "null");
    if (saved && typeof saved === "object") Object.assign(a11yState, saved);
  } catch {}

  function announceA11y(msg) {
    if (!a11yLive) return;
    a11yLive.textContent = "";
    setTimeout(() => { a11yLive.textContent = msg; }, 30);
  }

  function applyA11yState() {
    const root = document.documentElement;
    root.classList.toggle("a11y-font-lg", a11yState.font === 1);
    root.classList.toggle("a11y-font-xl", a11yState.font === 2);
    root.classList.toggle("a11y-contrast", Boolean(a11yState.contrast));
    root.classList.toggle("a11y-readable", Boolean(a11yState.readable));
    root.classList.toggle("a11y-focus", Boolean(a11yState.focus));
    root.classList.toggle("a11y-motion", Boolean(a11yState.motion));

    if (a11yFontVal) {
      a11yFontVal.textContent = a11yState.font === 2 ? "130%" : a11yState.font === 1 ? "115%" : "100%";
    }
    document.querySelectorAll("[data-a11y-toggle]").forEach((btn) => {
      const key = btn.dataset.a11yToggle;
      btn.setAttribute("aria-pressed", String(Boolean(a11yState[key])));
    });
    try { localStorage.setItem(A11Y_KEY, JSON.stringify(a11yState)); } catch {}
  }

  let preferredGermanVoice = null;
  function pickBestGermanVoice() {
    if (!("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const deVoices = voices.filter((v) => /^de(-|_|$)/i.test(v.lang || ""));
    if (!deVoices.length) return null;

    const priorities = [
      /katja.*natural/i,
      /amala.*natural/i,
      /seraphina.*natural/i,
      /tanja.*natural/i,
      /online\s*\(natural\)/i,
      /natural/i,
      /google\s+deutsch/i,
      /anna|helena|petra|vicki|katja/i,
    ];
    for (const rx of priorities) {
      const hit = deVoices.find((v) => rx.test(v.name || ""));
      if (hit) return hit;
    }
    return deVoices.find((v) => /de-de/i.test(v.lang || "")) || deVoices[0];
  }

  if ("speechSynthesis" in window) {
    preferredGermanVoice = pickBestGermanVoice();
    window.speechSynthesis.addEventListener("voiceschanged", () => {
      preferredGermanVoice = pickBestGermanVoice();
    });
  }

  window.__a11ySpeak = (text) => {
    if (!a11yState.tts || !("speechSynthesis" in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const plain = String(text)
        .replace(/https?:\/\/[^\s)]+/g, "")
        .replace(/\|[\s:|-]+\|/g, " ")
        .replace(/[*#|`[\]()]/g, " ")
        .replace(/€/g, " Euro ")
        .replace(/×/g, " mal ")
        .replace(/\bmax\./gi, "maximal")
        .replace(/\bcm\b/gi, "Zentimeter")
        .replace(/\bkg\b/gi, "Kilogramm")
        .replace(/\s+/g, " ")
        .trim();
      if (!plain) return;
      const u = new SpeechSynthesisUtterance(plain);
      const voice = preferredGermanVoice || pickBestGermanVoice();
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang || "de-DE";
      } else {
        u.lang = "de-DE";
      }
      u.rate = 1.04;
      u.pitch = 1.0;
      window.speechSynthesis.speak(u);
    } catch {}
  };

  function toggleA11yPanel(forceOpen) {
    if (!a11yPanel || !a11yToggleBtn) return;
    const willOpen = typeof forceOpen === "boolean" ? forceOpen : a11yPanel.hidden;
    a11yPanel.hidden = !willOpen;
    a11yToggleBtn.setAttribute("aria-expanded", String(willOpen));
    if (willOpen) {
      a11yCloseBtn && a11yCloseBtn.focus();
    } else {
      a11yToggleBtn.focus();
    }
  }

  if (a11yToggleBtn) a11yToggleBtn.addEventListener("click", () => toggleA11yPanel());
  if (a11yCloseBtn) a11yCloseBtn.addEventListener("click", () => toggleA11yPanel(false));
  document.querySelectorAll("[data-open-a11y]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      toggleA11yPanel(true);
    });
  });

  if (a11yFontInc) {
    a11yFontInc.addEventListener("click", () => {
      a11yState.font = Math.min(2, a11yState.font + 1);
      applyA11yState();
      announceA11y("Schriftgröße auf " + (a11yFontVal ? a11yFontVal.textContent : "") + " eingestellt.");
    });
  }
  if (a11yFontDec) {
    a11yFontDec.addEventListener("click", () => {
      a11yState.font = Math.max(0, a11yState.font - 1);
      applyA11yState();
      announceA11y("Schriftgröße auf " + (a11yFontVal ? a11yFontVal.textContent : "") + " eingestellt.");
    });
  }

  document.querySelectorAll("[data-a11y-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.a11yToggle;
      a11yState[key] = !a11yState[key];
      applyA11yState();
      announceA11y(key + (a11yState[key] ? " aktiviert." : " deaktiviert."));
    });
  });

  if (a11yResetBtn) {
    a11yResetBtn.addEventListener("click", () => {
      Object.assign(a11yState, { font: 0, contrast: false, readable: false, focus: false, motion: false, tts: false });
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      applyA11yState();
      announceA11y("Alle Barrierefreiheit-Einstellungen wurden zurückgesetzt.");
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && a11yPanel && !a11yPanel.hidden) {
      toggleA11yPanel(false);
    }
  });

  applyA11yState();
});
