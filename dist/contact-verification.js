let verificationScript;

function loadVerification() {
  verificationScript ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.onload = () => {
      if (window.turnstile) window.turnstile.ready(resolve);
      else reject(new Error("Verification could not load"));
    };
    script.onerror = () => {
      script.remove();
      reject(new Error("Verification could not load"));
    };
    document.head.append(script);
  }).catch((error) => {
    verificationScript = undefined;
    throw error;
  });
  return verificationScript;
}

for (const gate of document.querySelectorAll("[data-contact-kind]")) {
  const kind = gate.dataset.contactKind;
  const endpoint = `/api/contact-${kind}`;
  const status = gate.querySelector(".contact-status");
  const instructions = status.textContent;
  const challenge = gate.querySelector(".contact-challenge");
  const retry = gate.querySelector(".contact-retry");
  const contactLink = gate.querySelector(".contact-value");
  const isPhone = kind === "phone";
  const format = isPhone ? /^\+[1-9]\d{7,14}$/ : /^[^\s@?&#%]+@[^\s@?&#%]+\.[^\s@?&#%]+$/;
  let siteKey;
  let widget;
  let loading = false;

  fetch(endpoint)
    .then((response) => response.ok ? response.json() : null)
    .then((config) => {
      if (!config?.siteKey) return;
      siteKey = config.siteKey;
      gate.hidden = false;
    })
    .catch(() => {});

  function showRetry(message) {
    if (!contactLink.hidden) return;
    status.textContent = message;
    retry.hidden = false;
  }

  async function revealContact(token) {
    status.textContent = "Checking verification…";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token })
      });
      if (!response.ok) throw new Error("Verification rejected");
      const { [kind]: value } = await response.json();
      if (typeof value !== "string" || !format.test(value)) throw new Error("Invalid contact value");

      contactLink.textContent = value;
      contactLink.href = `${isPhone ? "tel" : "mailto"}:${value}`;
      contactLink.hidden = false;
      challenge.hidden = true;
      retry.hidden = true;
      status.textContent = isPhone ? "Verified. You can now call me." : "Verified. Here’s my backup email.";
    } catch {
      showRetry("Verification didn’t go through. Please try again.");
    }
  }

  async function startVerification() {
    if (loading || !contactLink.hidden) return;
    loading = true;
    retry.hidden = true;
    status.textContent = "Loading verification…";
    try {
      if (widget !== undefined) {
        window.turnstile.remove(widget);
        widget = undefined;
      }
      await loadVerification();
      status.textContent = instructions;
      widget = window.turnstile.render(challenge, {
        sitekey: siteKey,
        action: `reveal_${kind}`,
        size: challenge.clientWidth < 300 ? "compact" : "flexible",
        callback: revealContact,
        "error-callback": () => showRetry("Verification didn’t load. Please try again."),
        "expired-callback": () => showRetry("Verification expired. Please try again.")
      });
    } catch {
      showRetry("Verification is unavailable right now. You can still reach me on LinkedIn.");
    } finally {
      loading = false;
    }
  }

  gate.addEventListener("toggle", () => {
    if (gate.open && widget === undefined) startVerification();
  });
  retry.addEventListener("click", startVerification);
}
