import { exec, execFile } from "child_process";

// exec("ls -l", (err, stdout, stderr) => {
//     console.log("stdout", stdout.toString());
// });


execFile("node", ["-v"], (err, stdout) => {
    console.log(stdout);
});