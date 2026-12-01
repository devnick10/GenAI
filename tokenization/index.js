import {get_encoding} from "tiktoken"

const encodeforGpt2 = get_encoding("gpt2")

const encoded = encodeforGpt2.encode("Hello, world!")
console.log(encoded,"encoded text ") // [15496, 11, 995]

const deco = encodeforGpt2.decode(encoded); 

console.log("Decoded text ", new TextDecoder().decode(deco)) // Hello, world!   