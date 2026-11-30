function add<T>(a: T, b: T): T {
    return (a as any) + (b as any);
}

console.log(add<number>(5, 10));
console.log(add<string>("Hello, ", "World!"));
console.log(add<boolean>(true, false));