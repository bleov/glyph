import { Accordion } from "rsuite";

export default function BracketsInstructions() {
  return (
    <Accordion bordered width={"100%"} className="brackets-instructions">
      <Accordion.Panel header="Instructions" defaultExpanded>
        <ol>
          <li>Start by entering a short sentence into the box. This will be your puzzle's solution.</li>
          <li>
            Choose a word or part of a word to replace with a clue, and wrap it in square brackets.
            <br />
            Ex: <code>The quick [brow]n fox</code>
          </li>
          <li>
            Write the clue inside of the brackets in front of the word, then separate it from the answer with the vertical bar (|) symbol
            found above the enter key.
            <br />
            Ex: <code>The quick [bit of hair above the eye|brow]n fox</code>
          </li>
          <li>Keep adding clues until you are satisfied. For more complexity, try nesting clues inside of other clues.</li>
        </ol>
      </Accordion.Panel>
      <Accordion.Panel header="Tips">
        <ul>
          <li>Consider including an emoji as an additional clue or to clarify an ambiguous meaning.</li>
          <li>
            The solution text in official puzzles is always sentence case, while clues only capitalize proper nouns, individual letters, and
            acronyms. All answers are always lowercase.
          </li>
          <li>
            Bi-directional fill-in-the-blank clues are common in official puzzles. For example, <code>[tax ➡️ _____ ⬅️ city]</code> would
            equal <code>bracket</code> because both "tax bracket" and "bracket city" make sense.
          </li>
          <li>
            Numbers can be spelled out or kept as digits, the game will accept either. <code>(1 = one)</code> and <code>(1st = first)</code>
          </li>
        </ul>
      </Accordion.Panel>
    </Accordion>
  );
}
