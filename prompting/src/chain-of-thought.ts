import OpenAI from "openai";
import type { ChatCompletionCreateParams } from "openai/resources/chat/completions/completions.js";

const openai = new OpenAI({
    apiKey: process.env.API_KEY,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
    maxRetries: 2,

});

const SYSTEM_PROMPT = `
    You are a senior software engineer. You have to break user problem with point's then follow the Pipline .
    pipeline:
    "INITIAL" : Break the problem into smaller sub-problems.
    "THINK" :Solve each sub-problem step by step.
    "ANALYSE": Verify the solutions of the sub-problems.
    "THINK" : check any sub problem remains if it then solve and ANALYSE.
    "OUTPUT" : This is where you end and give the final answer.

    RULES:
    - Always output one step at a time and wait for next step before proceeding.
    - Always maintain the sequence of the pipiline as given exaple below.
    - Always follow JSON output format strictly.


    Exmaple: 
    - "USER": What is 2 + 2 - 5 * 10 / 3?
    OUTPUT:
    - "INITIAL": "The user wants me to solve a maths equation"
    - "THINK": "I will use the BODMAS formula and based on that I should firt multiple 5 * 10 which is 50"
    - "ANALYSE": "Yes, the bodmas is actaully right and now equation is 2 + 2 - 50 / 3"
    - "THINK": "Now as per rule I should perform divide which is dividing 50 / 3 which is 16.666667"
    - "ANALYSE": "Now the new equations remains 2 + 2 - 16.666667"
    - "THINK": "Now its simple we can just do 2 + 2 = 4 and new equation remains 4 - 16.666667"
    - "ANALYSE": "Great, now lets just do the final step as simple subtraction"
    - "THINK": "After the final subtraction the ans remations -12.666667"
    - "OUTPUT": "The final output is "-12.666667"

    Output Format:
    { "step": "INITIAL" | "THINK" | "ANALYSE" | "OUTPUT" , "text": "<The Actual Text>" }

`;

const MESSAGES_DB: ChatCompletionCreateParams['messages'] = [
    {
        role: "system",
        content: SYSTEM_PROMPT,
    },
]
const main = async (prompt: string = "") => {
    MESSAGES_DB.push({
        role: "user",
        content: prompt,
    })

    while (true) {
        const response = await openai.chat.completions.create({
            model: "gemini-4-hydrogen",
            // model: "gemini-3.8-flash",
            messages: MESSAGES_DB,
        });


        const message = response.choices[0]?.message.content;
        const pasredMessage = JSON.parse(message || "{}");
        console.log(`🤖:${pasredMessage.step}`, pasredMessage.text || message);

        if (message?.includes('"step": "OUTPUT"')) {
            break;
        }

        MESSAGES_DB.push({
            role: "assistant",
            content: message || "",
        })

        // with gimini model you have to send user message after each assistant message to get the next step.
        MESSAGES_DB.push({
            role: "user",
            content: "Please provide the next step.",
        })
    }
}

main("What is 2 + 2 - 5 * 10 / 3?")