# T3 Code (Rushi)

A layout for [Herdr App](https://herdr.dev), made from [herdr-t3](https://github.com/JinJieBeWater/herdr-t3). It sits beside herdr-t3, so you can switch between the two at any time.

## Install

Needs herdr-t3 with its Review extra already installed, plus `jq` and `rsync`.

```sh
scripts/install.sh
```

Then pick **T3 Code (Rushi)** in Settings › Look. `cmd-alt-l` flips between this layout and herdr-t3.

The installer adds two mods, one layout and its keys. It saves your `keys.json` first and leaves herdr-t3's and Review's files alone. Pins and settled agents are shared by both layouts.

## Credits and license

Most of this is herdr-t3's code, Apache-2.0, by JinJieBeWater, with changes: two of its mods are renamed and modified, and its layout names them. The exact version is in the latest commit on the `vendor/herdr-t3` branch. herdr-t3 credits Herdr App, T3 Code, Lucide and others in [its README](https://github.com/JinJieBeWater/herdr-t3#credits-and-license). See [LICENSE](LICENSE).
