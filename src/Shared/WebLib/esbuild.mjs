// esbuild.mjs - build script

import * as esbuild from "esbuild"
import { copy } from "esbuild-plugin-copy";
import "dotenv/config"
import * as fs from "fs/promises";

const buildType = (process.argv[2] || "debug");
const isRelease = buildType === "release";

async function replaceInFile(filename, textToReplace, replacementText){
    const originalText = await fs.readFile(filename, "utf8");
    const modifiedText = originalText.replace(textToReplace, replacementText);
    await fs.writeFile(filename, modifiedText, "utf8");
}

let postBuildPlugin = {
    name: "postBuildPlugin",
    setup(build) {
        const options = build.initialOptions;
        build.onEnd(async result => {
            if (result.errors.length == 0) {
                console.log("post build plugin...");

                // replace API keys in mapTest.html
                if (options.entryPoints.includes("./src/mapTest.html")) {
                    console.log("replacing API keys in mapTest.html...");
                    const filename = options.outdir + "/mapTest.html";
                    await replaceInFile(filename, "CESIUM_ION_API_KEY", process.env.CESIUM_ION_API_KEY);
                    await replaceInFile(filename, "BING_MAPS_API_KEY", process.env.BING_MAPS_API_KEY);
                }
            }
        });
    }
}

console.info("building with type " + buildType + ", release=" + isRelease);

const options = {
    entryPoints: [
        "./src/js/mapView.js",
        "./src/js/heightProfileView.js",
        "./src/mapView.html",
        "./src/mapTest.html",
        "./src/heightProfileView.html",
        "./src/heightProfileTest.html"
    ],
    outdir: "./dist-esbuild",
    bundle: true,
    format: "esm",
    target: "es2020",
    minify: isRelease,
    minifyWhitespace: isRelease,
    treeShaking: isRelease,
    sourcemap: true,
    metafile: true,
    legalComments: "external",
    define: {
        CESIUM_BASE_URL: JSON.stringify("./js/")
    },
    loader: {
        ".html": "copy"
    },
    plugins: [
        postBuildPlugin,
        copy({
            assets: [
                { from: "./src/images/*", to: "./images" },
                {
                    from: "./Assets/**/*",
                    to: "./js/Assets"
                },
                {
                    from: "./node_modules/cesium/Build/Cesium/Widgets/InfoBox/**/*",
                    to: "./js/Widgets/InfoBox"
                },
                {
                    from: "./node_modules/cesium/Build/Cesium/Widgets/NavigationHelpButton/**/*",
                    to: "./js/Widgets/NavigationHelpButton"
                },
                {
                    from: "./node_modules/cesium/Build/Cesium/Widgets/Images/NavigationHelp/**/*",
                    to: "./js/Widgets/Images/NavigationHelp"
                },
                { from: "./node_modules/cesium/Build/Cesium/Workers/**/*", to: "./js/Workers" },
                { from: "./node_modules/cesium/Build/Cesium/ThirdParty/Workers/**/*", to: "./js/ThirdParty/Workers" }
            ],
            watch: true,
        }),
    ],
    external: ["https", "http", "url", "zlib"]
}

try {
    if (buildType === "debug" || buildType === "release")
        await esbuild.build(options);
    else if (buildType === "watch"){
        const context = await esbuild.context(options);
        await context.watch();
    }
    else if (buildType === "serve")
    {
        const context = await esbuild.context(options);
        await context.serve({
            servedir: "dist-esbuild",
            port: 8080
        });
    }

} catch (e) {
    console.error("error while esbuild", e);
    process.exit(1)
}
