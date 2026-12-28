# Moon Unit

Big numbers mean nothing. Let's measure the Moon on your scale.

Name a unit after yourself and enter your height. If your height were the distance
from the Earth to the Moon, Moon Unit shows how big the Earth, Moon and Sun would be,
draws it to scale, and can show the Earth and Moon at real size on your screen.

A Free Ice Cream project, first made in Meteor in 2017 and rebuilt in 2026 as a
static Astro site.

## Run it

```bash
npm install
npm run dev      # http://localhost:4321
npm run check    # sanity-check the maths
npm run build    # static files in dist/
```

## Where things are

- `src/lib/scale.ts`: the maths, real sizes, unit formatting, everyday comparisons
- `src/lib/app.ts`: page behaviour, the drawing, share links, real-size calibration
- `src/pages/index.astro`: the page
- `src/styles/global.css`: the look

Share links look like `/?n=Donny&h=172` (`&u=imp` for feet and inches).

## The originals

The 2017 Meteor code is kept on two branches: `original-moon` (Moon Unit) and
`original-tinsel` (the Christmas tinsel calculator built on top of it).

## Deploying

Lives at https://moonunit.playintheshadowofdoom.com. To publish, run:

```bash
npm run deploy
```

It checks the maths, builds the site and rsyncs `dist/` to the server as the
`site-deploy` user, with the `~/.ssh/doom_site_deploy` key. The subdomain itself
(web folder, nginx, HTTPS) was set up once with `deploy/add-static-subdomain.sh moonunit`
from the playintheshadowofdoom repo.
