const model = "qwen2.5:3b";
const url = "http://127.0.0.1:11434/v1/chat/completions";

async function main() {
  console.log(`Sending direct fetch to: ${url}`);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer ollama"
      },
      body: JSON.stringify({
        model: model,
        messages: [{ role: "user", content: "Say hello in 3 words" }],
        temperature: 0.6,
        stream: false
      })
    });

    if (!res.ok) {
      console.log(`❌ HTTP Error: ${res.status}`);
      const text = await res.text();
      console.log(text);
      return;
    }

    const data = await res.json();
    console.log("✅ Success! Response:", data.choices[0].message.content.trim());
  } catch (error) {
    console.error("❌ Fetch Error:", error.message);
  }
}

main();
