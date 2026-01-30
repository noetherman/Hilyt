//+-----------------------------------------------------------------------------------------------+
//| LOGIC FOR HIGHLIGHTING TEXT SELECTIONS IN THE DOM                                             |
//+-----------------------------------------------------------------------------------------------+
//+-----------------------------------------------------------------------------------------------+

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
   if (msg.action === "HIGHLIGHT_IN_YELLOW") {
      highlightSelectedTextNodes('color-2');
   }
});





//+-----------------------------------------------------------------------------------------------+
//| UTILITY FUNCTIONS FOR HIGHLIGHTING TEXT SELECTIONS IN THE DOM                                 |     
//+-----------------------------------------------------------------------------------------------+
//+-----------------------------------------------------------------------------------------------+

/**
 * Get and validate the current text selection range at a specified index.
 * 
 * @param {number} [rangeIndex=0] - The index of the range to retrieve from the selection.
 * @returns {Range|null} The first Range object of the selection if valid, otherwise null.
 */
function getSelectionRange(rangeIndex = 0) {

   // Get the current selection
   const selection = window.getSelection();

   //----1. Does the selection object exist at all?
   if (!selection) {
      return null;
   }

   //----2. Is the selection collapsed? (no text selected)
   if (selection.isCollapsed) {
      return null;
   }

   //----3. Does the selection contain any ranges? (edge case)
   if (selection.rangeCount === 0) {
      return null;
   }

   return selection.getRangeAt(rangeIndex);
}



/**
 * Create a Tree-Walker that iterates over all text nodes intersecting the given Range.
 * 
 * @param {Range} range - The Range object representing the user's selection.
 * @returns {TreeWalker} A TreeWalker for text nodes within the selection range.
 */
function createTextNodesTreeWalker(range) {

   return document.createTreeWalker(
      range.commonAncestorContainer,
      NodeFilter.SHOW_TEXT,
      {
         acceptNode(node) {
            return range.intersectsNode(node)
               ? NodeFilter.FILTER_ACCEPT
               : NodeFilter.FILTER_REJECT;
         }
      }
   );
}



/**
 * Collect all non-empty text nodes from a TreeWalker.
 * 
 * @param {TreeWalker} walker - The TreeWalker instance to extract text nodes from.
 * @returns {Node[]} An array of nodes that are not empty or whitespace.
 */
function getTextNodesFromTreeWalker(range, treeWalker) {

   // Helper function that returns true if the node is non-empty text node
   const isTextNodeValid = (node) => {
      return node.nodeType === Node.TEXT_NODE && node.nodeValue.trim() !== '';
   };


   // Construct an array to hold the text nodes that will be highlighted
   let nodes = [];

   //----1. If the selection is inside multiple text nodes, add them all
   for (; ;) {
      range
      // Get the next node in the TreeWalker (depth-first)
      const _node = treeWalker.nextNode();

      //---- If the current treewalker node is null, exit the loop
      if (!_node) break;

      // Append the current text node to the <textNodes> array
      if (isTextNodeValid(_node)) {

         nodes.push(_node);
      }
   }

   //----2. If the selection is within a single node, add the node itself
   if (nodes.length === 0) {
      // Get the common ancestor node of the selection range 
      const _node = range.commonAncestorContainer;

      //---- If the current parent node is null, return an empty array
      if (!_node) return nodes;

      // Append the common ancestor node to the <textNodes> array
      if (isTextNodeValid(_node)) {

         nodes.push(_node);
      }
   }

   return nodes;
}



/**
 * Highlight the selected text nodes (one by one) in the DOM by wrapping them in a span element.
 * 
 * @param {string} color - The background color to use for highlighting.
 * @param {boolean} [clearSelection=true] - Whether to clear the selection after highlighting.
 */
function highlightSelectedTextNodes(color, clearSelection = true) {

   // Get the current selection range
   const selectionRange = getSelectionRange();

   //---- If the selection range is null, quit highlighting
   if (!selectionRange) return;

   // Get all the text nodes within the selection range
   const textNodesTreeWalker = createTextNodesTreeWalker(selectionRange);
   const textNodes = getTextNodesFromTreeWalker(selectionRange, textNodesTreeWalker);

   // Highlight each of the text-nodes in the selection range (one by one)
   textNodes.forEach((textNode) => {

      // Create a range for each of the selected text-node 
      const textNodeRange = document.createRange();

      //---- Wrap the text-node in the range for easy manipulation
      textNodeRange.selectNodeContents(textNode);

      //---- Adjust the startOffset if the text-node is the startContainer
      if (textNode === selectionRange.startContainer) {
         textNodeRange.setStart(textNode, selectionRange.startOffset);
      }

      //---- Adjust the endOffset if the text-node is the endContainer
      if (textNode === selectionRange.endContainer) {
         textNodeRange.setEnd(textNode, selectionRange.endOffset);
      }

      // Create a span element that will be used to highlight the text-node
      const highlight = document.createElement('span');
      highlight.className = color;

      // Apply the highlight styling to the text-node range
      textNodeRange.surroundContents(highlight);
   });

   // If specified (in args), clear the selection from the page
   if (clearSelection) {
      window.getSelection().removeAllRanges();
   }
}
