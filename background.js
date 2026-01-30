chrome.commands.onCommand.addListener((command) => {

    if (command === "HIGHLIGHT_IN_YELLOW") {

        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (!tabs[0].id) return;
            
            chrome.tabs.sendMessage(
                tabs[0].id, { action: "HIGHLIGHT_IN_YELLOW" });
        });
    }
});
