// The invite icon next to the site name opens a small box with a share link.

const inviteIcon = document.querySelector(".invite-icon");

function siteLink() {
  return new URL("index.html", window.location.href).href;
}

function closeInvite() {
  document.querySelector(".invite-backdrop")?.remove();
}

function openInvite() {
  if (document.querySelector(".invite-backdrop")) return;

  const link = siteLink();

  const backdrop = document.createElement("div");
  backdrop.className = "invite-backdrop";
  backdrop.innerHTML = `
    <div class="invite-box" role="dialog" aria-modal="true" aria-label="Invite people">
      <div class="eyebrow">INVITE PEOPLE</div>
      <h2>Bring a friend to Puzzle Lab</h2>
      <p>Send this link to a friend. They can join and play the same puzzles as you.</p>
      <input class="invite-link" type="text" readonly value="${link}" aria-label="Invite link">
      <div class="invite-actions">
        <button class="button" type="button" data-invite-copy>Copy link</button>
        <button class="button secondary" type="button" data-invite-close>Close</button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const input = backdrop.querySelector(".invite-link");

  backdrop.querySelector("[data-invite-copy]").addEventListener("click", async () => {
    input.select();

    try {
      if (navigator.share) {
        await navigator.share({ title: "Puzzle Lab", url: link });
        closeInvite();
        return;
      }
      await navigator.clipboard.writeText(link);
      backdrop.querySelector("[data-invite-copy]").textContent = "Link copied";
    } catch {
      try {
        document.execCommand("copy");
        backdrop.querySelector("[data-invite-copy]").textContent = "Link copied";
      } catch {
        backdrop.querySelector("[data-invite-copy]").textContent = "Press Ctrl+C to copy";
      }
    }
  });

  backdrop.querySelector("[data-invite-close]").addEventListener("click", closeInvite);
  backdrop.addEventListener("click", event => {
    if (event.target === backdrop) closeInvite();
  });

  document.addEventListener("keydown", function onKey(event) {
    if (event.key === "Escape") {
      closeInvite();
      document.removeEventListener("keydown", onKey);
    }
  });
}

if (inviteIcon) {
  inviteIcon.setAttribute("role", "button");
  inviteIcon.setAttribute("tabindex", "0");
  inviteIcon.addEventListener("click", openInvite);
  inviteIcon.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openInvite();
    }
  });
}
