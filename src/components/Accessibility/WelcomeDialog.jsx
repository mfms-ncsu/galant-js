/**
 * Welcomes users and opens Help.
 * @author Henry Tavares
 */
import { useState } from "react";
import IntroductionDialog from "./IntroductionDialog";
import shortcuts, { shortcutLabel } from "config/keyboardShortcuts";

export default function WelcomeDialog() {
    const [open, setOpen] = useState(true);
    if (!open) {
        return null;
    }

    function openHelp() {
        setOpen(false);
        window.setTimeout(() => window.dispatchEvent(new Event("open-help")), 0);
    }

    const text = `Explore graphs and follow algorithms one step at a time.

Press '${shortcutLabel(shortcuts.toggleSpeech)}' to turn speech on or off. To control speech speed use '${shortcutLabel(shortcuts.helpIncreaseSpeechSpeed)}' to increase it or '${shortcutLabel(shortcuts.helpDecreaseSpeechSpeed)}' to decrease it.

Open the Graph editor to load a graph, then the Algorithm editor to load an algorithm. You can replace either without reloading the other.

Use the Help button or press '${shortcutLabel(shortcuts.openHelp)}' for instructions.
Use the Continue button or press return/enter to continue.

And turn off your screen reader. Galant speaks things that are not necessarily visible to the sighted user.`;

    return <IntroductionDialog title="Welcome to GALANT" text={text} onClose={() => setOpen(false)} onHelp={openHelp} />;
}
