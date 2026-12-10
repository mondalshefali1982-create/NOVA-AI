// Wave 4: Shareable Read-Only Chats & One-Click Published Website Previews
(function () {
  const shareChatBtn = document.getElementById("shareChatBtn");
  const publishWebsiteBtn = document.getElementById("publishWebsiteBtn");
  const downloadWebsiteBtn = document.getElementById("downloadWebsiteBtn");
  const websiteStatusEl = document.getElementById("websiteStatus");

  // Keep Publish Preview button enabled state synchronized with Website Studio
  if (publishWebsiteBtn && downloadWebsiteBtn) {
    const syncBtnState = () => {
      publishWebsiteBtn.disabled = downloadWebsiteBtn.disabled;
    };
    syncBtnState();
    const observer = new MutationObserver(syncBtnState);
    observer.observe(downloadWebsiteBtn, { attributes: true, attributeFilter: ["disabled"] });
  }

  shareChatBtn?.addEventListener("click", async () => {
    if (!window.state?.authToken) {
      alert("Please sign in to create a public shareable chat link.");
      return;
    }
    const conv = window.NOVA_APP.getActiveConversation?.();
    if (!conv || !Array.isArray(conv.messages) || conv.messages.length === 0) {
      alert("Send at least one message before sharing this conversation.");
      return;
    }

    const origText = shareChatBtn.textContent;
    shareChatBtn.disabled = true;
    shareChatBtn.textContent = "⏳ Sharing...";

    try {
      const res = await window.NOVA_APP.callBackend(window.NOVA_APP.routes.sync, {
        action: "share",
        subAction: "create_chat",
        conversation: conv
      });
      if (res?.share?.id) {
        const shareUrl = `${window.location.origin}/share?id=${encodeURIComponent(res.share.id)}`;
        await navigator.clipboard?.writeText(shareUrl).catch(() => {});
        shareChatBtn.textContent = "✅ Link Copied!";
        setTimeout(() => {
          shareChatBtn.textContent = origText;
        }, 2500);
      }
    } catch (err) {
      alert(err.message || "Could not create shareable link.");
      shareChatBtn.textContent = origText;
    } finally {
      shareChatBtn.disabled = false;
    }
  });

  publishWebsiteBtn?.addEventListener("click", async () => {
    if (!window.state?.authToken) {
      alert("Please sign in to publish a live shareable website preview link.");
      return;
    }
    const site = window.state.currentWebsite;
    const html = site?.html || site?.files?.["index.html"] || "";
    if (!html) {
      alert("Generate a website first before publishing a preview.");
      return;
    }

    const origText = publishWebsiteBtn.textContent;
    publishWebsiteBtn.disabled = true;
    publishWebsiteBtn.textContent = "⏳ Publishing...";

    try {
      const res = await window.NOVA_APP.callBackend(window.NOVA_APP.routes.sync, {
        action: "share",
        subAction: "create_website",
        website: {
          name: site.name || "NOVA Generated Website",
          websiteType: site.websiteType || "Custom Website",
          html
        }
      });
      if (res?.share?.id) {
        const previewUrl = `${window.location.origin}/preview?id=${encodeURIComponent(res.share.id)}`;
        await navigator.clipboard?.writeText(previewUrl).catch(() => {});
        if (websiteStatusEl) {
          websiteStatusEl.textContent = `Published live! Shareable preview URL copied: ${previewUrl}`;
        }
        publishWebsiteBtn.textContent = "✅ URL Copied!";
        window.open(previewUrl, "_blank", "noopener,noreferrer");
        setTimeout(() => {
          publishWebsiteBtn.textContent = origText;
        }, 2500);
      }
    } catch (err) {
      alert(err.message || "Failed to publish website preview.");
      publishWebsiteBtn.textContent = origText;
    } finally {
      publishWebsiteBtn.disabled = false;
    }
  });
})();
