// esbuild.mjs - build script

import * as esbuild from "esbuild"
import { copy } from "esbuild-plugin-copy";
import { stripPragmaPlugin } from "./stripPragmaEsbuildPlugin.mjs"
import fs from "node:fs"
import "dotenv/config"

const buildType = (process.argv[2] || "debug");
const isRelease = buildType === "release";

console.info("Running esbuild with type " + buildType + "...");

const getEnvOrUndefined = (name) => {
    const value = process.env[name];
    return value == undefined ? "undefined" : JSON.stringify(value);
}

let options = {
    entryPoints: [
        "./src/js/mapView.js",
        "./src/js/heightProfileView.js",
        "./src/mapView.html",
        "./src/heightProfileView.html"
    ],
    outdir: "./dist",
    bundle: true,
    format: "esm",
    target: "es2020",
    minify: isRelease,
    treeShaking: isRelease,
    sourcemap: true,
    metafile: true,
    legalComments: "external",
    define: {
        CESIUM_BASE_URL: JSON.stringify("./js/"),
        CESIUM_ION_API_KEY: getEnvOrUndefined("CESIUM_ION_API_KEY"),
        BING_MAPS_API_KEY: getEnvOrUndefined("BING_MAPS_API_KEY")
    },
    loader: {
        ".html": "copy"
    },
    plugins: [
        stripPragmaPlugin({
            pragmas: {
                debug: !isRelease // keeps pragmas.debug in debug builds
            }
        }),
        copy({
            assets: [
                { from: "./src/images/*", to: "./images" },
                {
                    from: "./node_modules/cesium/Build/Cesium/Assets/**/*",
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
            globbyOptions: {
                ignore: ["**/Assets/Textures/**"],
            },
            watch: true,
        }),
    ],
    external: ["https", "http", "url", "zlib"]
}

if (!isRelease) {
    options.entryPoints.push(
        "./src/mapTest.html",
        "./src/heightProfileTest.html");
}

try {
    if (buildType === "debug" || buildType === "release") {
        const start = performance.now();

        let result = await esbuild.build(options);

        fs.writeFileSync("./dist/meta.json", JSON.stringify(result.metafile))

        const end = performance.now();
        console.info("Done in " + ((end - start)/1000).toFixed(1) + "s.");
    }
    else if (buildType === "watch"){
        const context = await esbuild.context(options);
        await context.watch();
    }
    else if (buildType === "serve")
    {
        const context = await esbuild.context(options);
        await context.serve({
            servedir: "dist",
            port: 8080
        });
    }

} catch (e) {
    console.error("error while esbuild", e);
    process.exit(1)
}
