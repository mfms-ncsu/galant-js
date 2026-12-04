import { useState } from "react"
import { getDefaultStore } from "jotai";
import { promptSpokenAtom } from "states/_atoms/atoms"
import shortcuts, { matchesShortcut } from "config/keyboardShortcuts";
import PrimaryButton from "components/Buttons/PrimaryButton";
import SpeechInterface from "interfaces/SpeechInterface/SpeechInterface";

const store = getDefaultStore();

/**
 * Creates a modal requesting the user for input.
 */
export default function InputPrompt({prompt, callback, promptRef}) {
    const [inputValue, setInputValue] = useState('');

    function getLabel() {
        if ( ! store.get(promptSpokenAtom) ) {
            SpeechInterface.speakText(prompt.label);
        }
        store.set(promptSpokenAtom, true);
        return prompt.label;
    }

    function onEnterPressed(event) {
        // does not work
        // if ( ! matchesShortcut(event, shortcuts.algorithmSubmitPrompt) ) {
        //     return;
        // }
        if ( ! matchesShortcut(event, shortcuts.submitPrompt) ) {
            return;
        }
        // Does not work here - see PromptComponent.jsx
        // SpeechInterface.speakText(inputValue + " entered");
        store.set(promptSpokenAtom, false);
        event.preventDefault();
        callback(inputValue);
    }

    return (
        <div className="bg-white shadow-lg p-4 rounded-xl" ref={promptRef}>
            <span className="block text-lg font-semibold pointer-events-none select-none">{getLabel()}</span>
            <input className="block h-8 w-full p-2 my-4 rounded bg-gray-200" value={inputValue} onChange={(event) => setInputValue(event.target.value)} onKeyDown={onEnterPressed} autoFocus />
            <PrimaryButton onClick={() => callback(inputValue)}>Submit</PrimaryButton>
        </div>
    );
}