const linesHTML = chapter.lines
    .map((line) => {
      if (!line.speaker || line.speaker.toLowerCase() === "narration") {
        return `
          <div class="chat-narration">
            ${formatParagraphs(line.en)}
          </div>
        `;
      }

      const speakers = line.speaker
        .split(/\s*(?:&|,|\band\b)\s*/i)
        .filter((s) => s.trim() !== "");

      const isMulti = speakers.length > 1;
      const avatarsHTML = speakers
        .map((sp) => {
          const charFile = sp.toLowerCase().replace(/[^a-z0-9]/g, "");
          const initials = sp.slice(0, 2).toUpperCase();
          return `
            <div class="chat-avatar">
              <img src="img/chars/${charFile}.webp" alt="${sp}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
              <span class="chat-avatar-fallback">${initials}</span>
            </div>
          `;
        })
        .join("");

      return `
        <div class="chat-row">
          <div class="chat-avatar-group ${isMulti ? "multi" : ""}">
            ${avatarsHTML}
          </div>
          <div class="chat-body">
            <div class="chat-speaker">${line.speaker}</div>
            <div class="chat-text">
              ${formatParagraphs(line.en)}
            </div>
          </div>
        </div>
      `;
    })
    .join("");
