/**
 * AI Log Analysis Service
 * 
 * Integrates with the Anthropic Claude API to intelligently analyze authentication logs.
 * This service takes raw log data and asks the AI to determine the root cause of failures
 * and suggest potential fixes.
 */

/**
 * Calls Claude API for log analysis.
 * 
 * Flow:
 * 1. Ensure the API key is present.
 * 2. Construct a System Prompt to strictly guide the AI's behavior and output format (JSON only).
 * 3. Send the raw log data as the User Prompt.
 * 4. Parse the AI's response to extract the JSON object.
 * 
 * @param {Array} logs - An array of authentication log objects from the database
 * @returns {Object} JSON object containing { rootCause, explanation, suggestedFix }
 */
async function explainLogs(logs) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  
  if (!apiKey) {
    throw new Error('Anthropic API key is not configured');
  }

  // The System Prompt is crucial for steering the LLM. 
  // We explicitly demand strict JSON output to make programmatic parsing reliable.
  const systemPrompt = "You are an authentication systems expert. Analyse the provided authentication logs and return ONLY a JSON object with exactly these keys: rootCause (string), explanation (string), suggestedFix (string). Be concise and technical. No extra text outside the JSON.";
  
  // Convert the array of log objects into a string format the AI can read
  const userPrompt = JSON.stringify(logs);

  // Use native Node.js fetch (available in Node 18+) to call the Anthropic API
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-3-5-sonnet-20241022', // We use the Sonnet model as it strikes a good balance between speed and reasoning
      max_tokens: 1024,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: userPrompt
        }
      ]
    })
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error('Claude API Error:', errorBody);
    throw new Error('Failed to fetch explanation from AI');
  }

  const data = await response.json();
  // Extract the text content from the Anthropic response structure
  const content = data.content[0].text;
  
  try {
    // Attempt to parse the string returned by Claude into a JS object.
    // If the model hallucinated text outside the JSON block, this might throw, 
    // hence the try/catch block.
    return JSON.parse(content);
  } catch (err) {
    console.error('Failed to parse AI response as JSON:', content);
    throw new Error('Invalid JSON format received from AI');
  }
}

module.exports = {
  explainLogs
};
