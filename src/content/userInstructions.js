/**
 * In-app Galant user instructions, shown as navigable help sections.
 */
export const helpSections = [
    {
        id: "overview",
        title: "Getting started",
        paragraphs: [
            "Use Up and Down arrows to move between sections in the instructions. Press Space to hear a section again. Hit return/enter to close instructions.",
            "Galant lets you load a graph and follow an algorithm one step at a time. Press 'v' to turn speech on or off.  Plus and minus speed up or slow down speech speed.",
        ],
    },
    {
        id: "workflow",
        title: "Typical workflow",
        paragraphs: [
            "A typical workflow is: load a graph, load an algorithm and step through the algorithm.",
            "You can run the same algorithm on a different graph if you load the new graph while the algorithm is running. Doing so will automatically restart the algorithm on the new graph.", 
            "Or you can load a new algorithm and run it on the same graph. The next section explains how to load graphs and algorithms."
        ]
    },
    {
        id: "load",
        title: "Load a graph or algorithm",
        items: [
            "From the main window, press 'g' for the graph editor or 'a' (ae) for the algorithm editor. In an editor, Ctrl+Shift+E gives a list of examples.",
            "Within this list, use up/down arrows to choose an example and return/enter to open it in the editor. Escape or space bar will close the examples without making a choice.",
            "Press Ctrl+Shift+L to load the chosen graph or algorithm.",
        ],
    },
    {
        id: "run-algorithm",
        title: "Run an algorithm",
        paragraphs: [
            "In the main window, Right arrow steps forward and left arrow steps back.  Stepping forward or back interrupts the current spoken narration and begins the  narration for the next step.",
            "Press semicolon to restart the algorithm or 'q' to exit. You should restart unless you want to change the current graph before running the algorithm again.",
            "The most important change for most algorithms is whether or not the graph is directed; press 'd' to change from undirected to directed or vice-versa.",
        ],
    },
    {
        id: "explore",
        title: "Explore with the keyboard",
        paragraphs: [
            "Press Shift+G to switch graph exploration mode on or off.",
            "In exploration mode, use up and down arrows select an edge incident on current node. A right arrow follows the edge to its other endpoint and a left arrow returns you to the previous node. Use the space key to repeat the description of the current node. Escape stops narration.",
            "Exploration is turned off when an algorithm is started.",
        ],
    },
    {
        id: "queries",
        title: "Query popups",
        paragraphs: [
            "Some algorithms ask for typed user input via a query popup.",
            "If the response is not admissible, the algorithm will give guidance and try again.",
            "When there is a list of options, a user can type '?' for a random option, '!' for the first and '$' for the last option in the list. This is useful in cases where, for example, nodes are names of cities that are easy to misspell."
        ],
    },
    {
        id: "shortcuts-main",
        title: "Keyboard shortcuts in main window",
        paragraphs: [
            "escape will usually exit from any menu or window",
            "'h' for help",
            "'a' and 'g' for algorithm and graph editors, respectively",
            "Shift-G to enter or exit exploration (GSK) mode",
            "'z' and 'y' to undo and redo edit operations, respectively",
            "'s' to save the main window graph to the graph editor",
            "'d' for changing from directed to undirected graph or vice versa; this is not an edit operation",
            "'p' for the preferences menu",
            "'e' and 'n' for menus setting edge and node display options, respectively",
        ],
    },
    {
        id: "shortcuts-editor",
        title: "Keyboard shortcuts in editor windows",
        paragraphs: [
            "Control-Shift-L for loading the current graph or algorithm; in case of an algorithm, loading it also starts running it.",
            "Control-Shift-E for a menu of examples",
            "Control-Shift-O for opening a file stored on the computer",
            "Control-Shift-S for saving a file to the computer",
        ],
    },
    {
        id: "preferences",
        title: "Preferences",
        paragraphs: [
            "Hit 'p' or the Preferences button to specify preferences such as speech speed, graph appearance, or editor settings. Tab through the settings and hit Return or Done to close.",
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
