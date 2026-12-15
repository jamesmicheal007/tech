# jamesmicheal007.tech

Personal portfolio of Maria Michael James, Senior Full Stack .NET Engineer.

Plain HTML, CSS and JavaScript with a Three.js 3D background (loaded from jsDelivr). There is no build step.

| File | What it holds |
| --- | --- |
| `index.html` | All page text |
| `css/style.css` | Colours, layout, responsive rules |
| `js/main.js` | Menu, scroll effects, typing line, skill sphere |
| `js/scene.js` | 3D particle background |
| `assets/` | Photo, resume PDF, favicon |

To update the resume, replace `assets/Maria_Michael_James_Resume.pdf` and keep the same name.

## Run locally

Serve the folder with any static server (opening the file directly will not load the 3D module):

```
npx serve .
```

## Publish with GitHub Pages

1. In this repository: **Settings → Pages → Build and deployment**. Source: *Deploy from a branch*, branch `main`, folder `/ (root)`.
2. At your domain provider, add these DNS records:

   | Type | Host | Value |
   | --- | --- | --- |
   | A | @ | 185.199.108.153 |
   | A | @ | 185.199.109.153 |
   | A | @ | 185.199.110.153 |
   | A | @ | 185.199.111.153 |
   | CNAME | www | jamesmicheal007.github.io |

3. Back in **Settings → Pages**, confirm the custom domain is `jamesmicheal007.tech`, then tick **Enforce HTTPS** once it becomes available.
