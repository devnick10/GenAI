import OpenAI from "openai";

const openai = new OpenAI({
    apiKey: process.env.API_KEY,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/"
});

const main = async () => {

    const response = await openai.chat.completions.create({
        model: "gemini-4-hydrogen",
        messages: [
            {
                role: "system",
                content: "You are a helpful assistant."
            },
            {
                role: "user",
                content: "Tell me 2 + 2",
            },
        ],
    });

    console.log("Ans from agent: ",response.choices[0]?.message.content)
}

main()