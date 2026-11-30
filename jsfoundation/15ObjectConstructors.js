
// Object Constructor Example

// function CreateTool(name,version){
// 	this.name = name;
// 	this.version=version;

//     this.act = function(){ //functions
//         console.log(`Acting with tool: ${this.name}`);
//     }
// }

class CreateTool {
    constructor(name, version) {
        this.name = name;
        this.version = version;
    }

    act() { //methods
        console.log(`Acting with tool: ${this.name}`);
    }
}

let tool1 = new CreateTool("selenium",4);
let tool2 = new CreateTool("playwright",1.65);

console.log(tool1.name);
console.log(tool1.version);
console.log(tool2.name);
console.log(tool2.version);

tool1.act();
tool2.act();
