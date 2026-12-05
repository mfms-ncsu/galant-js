/**
 * Shows the description of an algorithm; called via the description() function in Thread.js
 * @author Henry Tavares
 */
import IntroductionDialog from "components/Accessibility/IntroductionDialog";

export default function DescriptionPrompt({ prompt, callback }) {
    return <IntroductionDialog title="About this algorithm" text={prompt.text} onClose={callback} />;
}
