import { useEffect } from "react";
import shortcuts, { matchesShortcut, shortcutHint, setShortcutMode, getShortcutMode } from "config/keyboardShortcuts";
import GraphInterface from "interfaces/GraphInterface/GraphInterface";
import { graphAtom } from 'states/_atoms/atoms';
import SpeechInterface from "interfaces/SpeechInterface/SpeechInterface";
import EditorButton from "components/Buttons/EditorButton";
import ControlSettingsPopover from "components/Popovers/ControlSettingsPopover"
import NodeSettingsPopover from "components/Popovers/NodeSettingsPopover"
import EdgeSettingsPopover from "components/Popovers/EdgeSettingsPopover"
import { useAtom } from "jotai";
import { gskModeAtom } from "states/_atoms/atoms";
import UserPreferencesPopover from "components/Popovers/UserPreferencesPopover";
import HelpPopover from "components/Popovers/HelpPopover";

/**
 * @returns a string to be spoken when an editor window is opened
 * @param type either "graph" or "algorithm"
 */
function editorIntroMessage(type) {
    let introString = "Welcome to the ";
    introString += type;
    introString += " editor.";
    introString += " Control-Shift-L to load current "
    introString += type;
    introString += " Control-Shift-E to browse examples."
    // @todo add instructions about the other options?
    // probably not, since they're for advanced users
    return introString;
}

function unableToOpenMessage(type) {
    let errorString = "The ";
    errorString += type;
    errorString += " editor could not open. Allow popups for Galant and try again."
    return errorString;
}

/**
 * Opens the graph editor in a new window.
 * Preferred over a Link to ensure only one instance open at a time. 
 */
function openGraphEditor() {
    const editor = window.open('/grapheditor', 'Graph Editor', `width=${window.screen.width / 2}, height=${window.screen.height}`);
    if (editor) {
        SpeechInterface.interruptAndSpeak(editorIntroMessage("graph"));
    } else {
        SpeechInterface.interruptAndSpeak(unableToOpenMessage("graph"));
    }
}

/**
 * Speaks the state of directedness.
 * @param directed true iff the graph is now directed
 */
function speakDirectedness(directed) {
    if ( ! directed ) {
        SpeechInterface.interruptAndSpeak("Edges are now undirected. Reload a running algorithm for this to take effect.");
    }
    else {
        SpeechInterface.interruptAndSpeak("Graph is now directed. All edges point from  source to target. Reload a running algorithm for this to take effect.");
    }
}

/**
 * Opens the algorithm editor in a new window.
 * Preferred over a Link to ensure only one instance open at a time. 
 */
function openAlgorithmEditor() {
    const editor = window.open('/algorithmeditor', 'Algorithm Editor', `width=${window.screen.width / 2}, height=${window.screen.height}`);
    if (editor) {
        SpeechInterface.interruptAndSpeak(editorIntroMessage("algorithm"));
    } else {
        SpeechInterface.interruptAndSpeak(unableToOpenMessage("algorithm"));
    }
}

/**
 * Header component for Graph containing menu buttons and popovers.
 */
export default function Header() {
    const [gskMode, setGskMode] = useAtom(gskModeAtom);
    const [graph, setGraph] = useAtom(graphAtom);

    // Keep keyboard mode synchronized with the saved setting.
    useEffect(() => {
        if (getShortcutMode() === "help") {
            return;
        }
        setShortcutMode(gskMode ? "gsk" : "default");
    }, [gskMode]);

    // Shift+G updates the same setting as the popover toggle.
    useEffect(() => {
        function onKeyDown(event) {
            if (!matchesShortcut(event, shortcuts.toggleGskMode)) {
                return;
            }

            event.preventDefault();
            const next = !gskMode;
            setGskMode(next);
            SpeechInterface.announceGskState(next);
        }

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [gskMode, setGskMode]);

    // Keyboard shortcuts for various settings that are also in popovers:
    //  NodeSettingsPopover, EdgeSettingsPopover and ControlSettingsPopover
    useEffect(() => {
        function onKeyDown(event) {
            if ( matchesShortcut(event, shortcuts.toggleDirected) ) {
                if ( GraphInterface.isDirected(graph) ) {
                    setGraph(GraphInterface.setDirected(graph, false));
                    speakDirectedness(false);
                }
                else {
                    setGraph(GraphInterface.setDirected(graph, true));
                    speakDirectedness(true);
                }
            }
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [graph, setGraph])

    useEffect(() => {
        return () => setShortcutMode("default");
    }, []);


    return (
        <header className="absolute top-1 left-1 right-1 z-10 flex justify-between pointer-events-none">
            <div className="flex-col space-y-1 whitespace-nowrap">
                <p className="font-bold">Editors</p>
                <EditorButton shortcut={shortcuts.openAlgorithmEditor} callback={openAlgorithmEditor} onClick={openAlgorithmEditor}>
                    Algorithm{shortcutHint(shortcuts.openAlgorithmEditor)}
                </EditorButton>
                <EditorButton shortcut={shortcuts.openGraphEditor} callback={openGraphEditor} onClick={openGraphEditor}>
                    Graph{shortcutHint(shortcuts.openGraphEditor)}
                </EditorButton>
                <HelpPopover />
            </div>

            <div className="flex-col space-y-1 whitespace-nowrap">
                <p className="font-bold">Preferences</p>
                <ControlSettingsPopover />
                <NodeSettingsPopover />
                <EdgeSettingsPopover />
                <UserPreferencesPopover />
            </div>
        </header>
    );
}
