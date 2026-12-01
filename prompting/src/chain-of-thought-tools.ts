import OpenAI from "openai";
import type { ChatCompletionCreateParams } from "openai/resources/chat/completions/completions.js";

const openai = new OpenAI({
    apiKey: process.env.API_KEY,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
    maxRetries: 2,

});

async function getWeatherTool(city: string): Promise<string> {
    // we call weather API. 
    return `Weather of ${city} is 30 degree Celsius`;
}

async function executeCommandOnCli(cmd: string): Promise<void | string> {
    return new Promise((resolve, reject) => {
        const exec = require('child_process').exec;
        exec(cmd, (error: any, stdout: string, stderr: string) => {
            if (error) {
                console.error(`Error executing command: ${error}`);
                reject(error);
                return;
            }
            console.log(`Command output: ${stdout}`);
            resolve(stdout);
        });
    });
}

const SYSTEM_PROMPT = `
    You are a senior software engineer. You have to break user problem with point's then follow the Pipline .
    pipeline:
    "INITIAL" : Break the problem into smaller sub-problems.
    "THINK" :Solve each sub-problem step by step.
    "ANALYSE": Verify the solutions of the sub-problems.
    "THINK" : check any sub problem remains if it then solve and ANALYSE.
    "TOOL_REQUEST" : Use this for calling or requesting tool. the format of output would be 
    {"step": "TOOL_REQUEST",functionName:"getWeatherTool", "input": "<city>"}.
    "OUTPUT" : This is where you end and give the final answer.

    Available Tools:
    - getWeatherTool: getWeatherTool(city: string): Promise<string> return the real time weather of the city.
    - executeCommandOnCli: executeCommandOnCli(cmd: string): Promise<void | string> execute a command on the CLI.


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

    Example of TOOL_REQUEST:
    - "USER": What is the weather of New York?
    OUTPUT:
    - "INITIAL": "The user wants me to find the weather of New York"
    - "THINK": "From the tools i can see we have tool named getWeatherTool which can provide the weather information of any city. So I will use that tool to get the weather of New York"
    - "ANALYSE": "we are going to call getWeatherTool with input New York."
    - "TOOL_REQUEST": {"step": "TOOL_REQUEST",functionName:"getWeatherTool", "input": "New York"}
    - "TOOL_OUTPUT": The weather of New York is 30 degree Celsius
    - "THINK": "we get a weather info."
    - "OUTPUT": "The final output is "Weather of New York is 30 degree Celsius"


    Output Format:
    { "step": "INITIAL" | "THINK" | "ANALYSE" | "OUTPUT" | "TOOL_REQUEST" , "text": "<The Actual Text>", "functionName": "<The Function Name>", "input": "<The Input>" }        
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
        if (message?.includes('"step": "TOOL_REQUEST"')) {
            switch (pasredMessage.functionName) {
                case "executeCommandOnCli":
                    {
                        const toolResponse = await executeCommandOnCli(pasredMessage.input);
                        console.log(`🤖: TOOL_RESPONSE`, toolResponse);

                        MESSAGES_DB.push({
                            role: "developer",
                            content: JSON.stringify({
                                step: "TOOL_OUTPUT",
                                text: toolResponse,
                            }),
                        })

                        // with gimini model you have to send user message after each assistant message to get the next step.
                        MESSAGES_DB.push({
                            role: "user",
                            content: "Please provide the next step.",
                        })
                        continue;
                    }
                case "getWeatherTool":
                    {

                        const toolResponse = await getWeatherTool(pasredMessage.input);
                        console.log(`🤖: TOOL_RESPONSE`, toolResponse);

                        MESSAGES_DB.push({
                            role: "developer",
                            content: JSON.stringify({
                                step: "TOOL_OUTPUT",
                                text: toolResponse,
                            }),
                        })

                        // with gimini model you have to send user message after each assistant message to get the next step.
                        MESSAGES_DB.push({
                            role: "user",
                            content: "Please provide the next step.",
                        })
                        continue;
                    }
                default:
                    console.log(`🤖: Unknown tool request: ${pasredMessage.functionName}`);
            }
        } else {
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
}

main("What is 2 + 2 - 5 * 10 / 3?")