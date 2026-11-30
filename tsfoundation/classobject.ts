
interface Tool { // Interface defining the structure for tool classes
    act(): void;
    actOn(Browser: string, version?: number): void; //? means optional
}

class CreateTool implements Tool {
    // Encapsulation: private properties can only be accessed within the class
    private name: string;
    private version: number;

    constructor(name: string, version: number) {
        this.name = name;
        this.version = version;
    }

    act() { // Method: defines the action for the tool
        console.log(`Acting with tool: ${this.name}`);
    }

    actOn(Browser: string) { // Method: defines the action for the tool on a specific browser
        console.log(`Acting with tool: ${this.name} on browser: ${Browser}`);
    }

}

// Inheritance: creating a subclass that extends the CreateTool class
class AdvancedTool extends CreateTool { // Inheritance: AdvancedTool inherits from CreateTool
    private features: string[];

    constructor(name: string, version: number, features: string[]) {
        super(name, version); //initialize the parent class properties
        this.features = features;
    }

    showFeatures() {
        console.log(`Features of ${this.features.join(", ")}`);
    }

    act() {
        // super.act(); // Call the parent class's act method
        console.log(`Acting with advanced tool features: ${this.features.join(", ")}`);
    }
    actOn(Browser: string, version?: number) { // Overriding the actOn method for advanced tool
        console.log(`Acting with advanced tool features: ${this.features.join(", ")} on browser: ${Browser} with version: ${version ?? "default"}`);
    }
}

let tool1 = new CreateTool("selenium", 4);
let tool2 = new CreateTool("playwright", 1.65);

// Accessing private properties directly will cause an error
// console.log(tool1.name);
// console.log(tool1.version);
// console.log(tool2.name);
// console.log(tool2.version);
tool1.act();
tool2.act();

let advancedTool = new AdvancedTool("cypress", 10, ["feature1", "feature2"]);
advancedTool.act(); //over riding the act method of the parent class
advancedTool.showFeatures();
advancedTool.actOn("chrome"); // call parent method with default version
advancedTool.actOn("chrome", 12); // call extended method with specified version
