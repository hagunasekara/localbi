const OLLAMA_BASE_URL = "http://localhost:11434";
const MODEL_NAME = "llama3:latest";

export async function checkOllamaHealth() {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`);
    if (!response.ok) {
      return { available: false, error: "Ollama not responding" };
    }

    const data = await response.json();
    const hasModel = data.models?.some((m) => m.name.includes("llama3"));

    return {
      available: true,
      hasModel: hasModel,
      models: data.models?.map((m) => m.name) || [],
    };
  } catch (error) {
    return {
      available: false,
      error: `Ollama connection failed: ${error.message}`,
    };
  }
}

export async function generateSQL(prompt, systemPrompt) {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL_NAME,
        prompt: prompt,
        system: systemPrompt,
        stream: false,
        options: {
          temperature: 0.1,
          top_p: 0.9,
          num_predict: 500,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.statusText}`);
    }

    const data = await response.json();
    return {
      success: true,
      sql: data.response.trim(),
      model: MODEL_NAME,
    };
  } catch (error) {
    console.error("Ollama generation error:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}
