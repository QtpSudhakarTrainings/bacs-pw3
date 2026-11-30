// 2000, 500, 200,100, 50, 20, 20, 10, 5, 2, 1

//get the minimum denominations
let n = 9999;

let den = [2000, 500, 200, 100, 50, 20, 10, 5, 2, 1];

// for (let i = 0; i < den.length; i++) {

//     let nOfden = Math.floor(n / den[i])
//     if (nOfden != 0) {
//         console.log(nOfden + "*" + den[i] + "=" + nOfden * den[i])
//         n = n % den[i]
//     }
// }

for (let i of den) {

    let nOfden = Math.floor(n / i)
    if (nOfden != 0) {
        console.log(nOfden + "*" + i + "=" + nOfden * i)
        n = n % i
    }
}

// let twoks = Math.floor(n / 2000) //round down
// console.log(twoks + "*2000=" + twoks * 2000) //4*2000=8000
// n = n % 2000

// let fiveh = Math.floor(n / 500) //round down
// console.log(fiveh + "*" + "500=" + fiveh * 500)
// n = n % 500

// let twoh = Math.floor(n / 200) //round down
// console.log(twoh + "*" + "200=" + twoh * 200)
// n = n % 200

// let oneh = Math.floor(n / 100) //round down
// console.log(oneh + "*" + "100=" + oneh * 100)
// n = n % 100

//2000*4 = 8000
//500*3= 1500
//200*2= 400
//50*1 = 50
//20*2 = 40
//5*1 = 5
//2*2 = 4

