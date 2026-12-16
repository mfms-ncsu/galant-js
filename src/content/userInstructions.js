/**
 * In-app Galant user instructions, shown as navigable help sections.
 */
export const helpSections = [
    {
        id: "overview",
        title: "Getting started",
        paragraphs: [
            "Galant lets you load a graph and follow an algorithm one step at a time. Press 'v' to turn speech on or off.",
            "Use Tab and Shift+Tab to move between controls. Press Enter or Space to activate a button.",
            "Use Up and Down arrows to move between sections in the instructions. Press Space to hear the section again. Plus and minus speed up or slow down speech speed. Hit H or Escape to close instructions.",
        ],
    },
    {
        id: "load",
        title: "Load a graph and algorithm",
        items: [
            "From the main window, press G for the Graph Editor. Press Ctrl+Shift+O to open a file or Ctrl+Shift+E for Examples.",
            "In Examples, use Up and Down to choose a file and Enter to open it in the editor. Escape closes Examples.",
            "Press Ctrl+Shift+L to load the open file into the main window. Return there and press A for the Algorithm Editor. Choose and load an algorithm the same way.",
        ],
    },
    {
        id: "run-algorithm",
        title: "Run an algorithm",
        paragraphs: [
            "In the main window, Right arrow steps forward and Left arrow steps back. You can also click the arrows below the graph. Moving to another step stops the previous narration.",
            "Press semicolon to restart, X to export the current graph, or Q to exit. Load another algorithm to reuse the graph. Loading a different graph starts the selected algorithm again.",
        ],
    },
    {
        id: "explore",
        title: "Explore with the keyboard",
        paragraphs: [
            "Press Shift+G to switch graph exploration mode on or off. The mode change is spoken even when ordinary speech is off.",
            "In exploration mode, use up and down arrows select an edge incident on current node. A right arrow follows the edge to its other endpoint and a left arrow returns you to the previous node. Use the space key to repeat the description of the current node. Escape stops narration.",
            "Exploration is turned off when an algorithm is started.",
        ],
    },
    {
        id: "preferences",
        title: "Preferences and graph editing",
        paragraphs: [
            "Hit 'p' or the Preferences button to specify preferences such as speech speed, graph appearance, or editor settings. Tab through the settings and hit Return or Done to close.",
            "Use Layout to fit or arrange the graph. Press 'n' for node settings or 'e' for edge settings.",
            "Shortcut 'd' toggles directness of edges",
             "In edit mode, 'z' undoes a change, 'y' redoes it, and 'r' reverts, undoes all changes.",
            "Press 's' to copy graph edits to the graph editor. Use Ctrl+Shift+S in an editor to download its file.",
        ],
    },
    {
        id: "more-information",
        title: "More Information",
        paragraphs: [
            "A User Guide document at tinyurl.com/galant-user-instructions has instructions for creating and editing graphs and algorithms, among other details.",
        ],
    },
];

// This is the displayed title; the spoken title is in HelpPopover.js
export const helpTitle = "Galant User Instructions";

/**
 * Spoken text for one help section, including its place in the list.
 */
export function speakHelpSection(index) {
    const section = helpSections[index];
    if (!section) {
        return "";
    }

    const parts = [
        `Section ${index + 1} of ${helpSections.length}. ${section.title}.`,
        ...(section.paragraphs ?? []),
        ...(section.items ?? []).map((item, itemIndex) => `Step ${itemIndex + 1}. ${item}`),
    ];

    return parts.join(" ");
}
