# Campaign content review

Source: `Portfolio (Avinash).pdf` (26 pages, unchanged). Images were extracted as the original embedded JPEG bytes, without re-encoding. Transparency masks and exact duplicates were skipped.

Images in each folder are numbered in the order the site will show them. The order and alt text are recorded in `campaigns.json`.

## Campaigns

| # | Project | PDF pages | final | placements | video | bts | Images under 1000 px (longest edge) | Missing content |
|---|---|---|---|---|---|---|---|---|
| 1 | Ruby Hospital | 3 | 4 | 2 | 0 | 1 | none | No image of the "institutional communication platforms" placement |
| 2 | Dhruv Global School | 4–6 | 11 | 6 | 4 | 3 | final-03, 05, 06, 07 (720×720); video-01 to 04 (320×180) | 4 real videos; no image of the bus or institutional branding placements |
| 3 | Marriott Bonvoy and Hyatt | 7–10 | 27 | 6 | 10 | 2 | video-01 to 10 (320×180) | 10 real videos |
| 4 | NWS and Silvogue by Ranka | 11–12 | 8 | 4 | 8 | 0 | video-01 to 08 (360×640) | 8 real videos |
| 5 | Skinvest | 13–14 | 12 | 7 | 2 | 1 | video-01, 02 (320×180) | 2 real videos; no image of the "digital marketing" placement |
| 6 | GoEgo | 19 | 8 | 0 | 0 | 0 | none | No placement images; no standalone final composites (see questions) |
| 7 | Wet n Joy | 23–24 | 4 | 4 | 2 | 2 | placement-04 (320×698); video-01, 02 (320×180) | 2 real videos; no image of the digital or social reel placements; 4 unclassified frames in `unsorted/` |
| 8 | Big Mishra (short) | 15 | 4 | 1 | 0 | 0 | none | Execution text (the PDF has none) |
| | **Total** | | **78** | **30** | **26** | **9** | **31** | |

Notes on content:
- **Video thumbnails are placeholders.** Every file in a `video/` folder is a still taken from the PDF, marked `"placeholder": true` in `campaigns.json`. No video file or link exists in the PDF.
- **Placements** are listed only where the PDF names them in text or shows them in an image. The `evidence` field in `campaigns.json` records which: "text", "image" or "text and image".
- **Summaries** are new text written only from facts in the PDF. Objective, approach and execution are copied word for word. The only change is that ligatures (ﬁ, ﬂ) were converted to plain letters.
- **Ruby Hospital, final-04** is the "Timely Aid on Two Wheelers" print ad layout. It is the finished creative, not a photo of the ad in place, so it is in `final`.
- **Dhruv Global School, placement: social media.** The Instagram screenshot reuses the image in final-09.
- **GoEgo, final-02 to 08** are presentation panels. Each shows a finished composite beside the frames it was built from.

## Not campaigns (stored, not used on the Campaign section)

| Project | Type | PDF page | Images | Under 1000 px | Notes |
|---|---|---|---|---|---|
| Lil Goodness | product | 16 | 7 | none | |
| Industrial Product | product | 17 | 8 | none | Original images had transparency masks; the masks were not kept |
| Let's Furniture | product | 18 | 6 | none | Same as above |
| Architecture and Interior | gallery | 20 | 11 | none | One image is an exact duplicate of Marriott final-01 and was not copied again |
| Real Estate and YOHO | gallery | 21 | 12 | gallery-04, 08 (320×180 video stills) | Contains two projects on one page |
| Corporate Portraits | gallery | 22 | 9 | none | One image is an exact duplicate of Ruby Hospital final-03 and was not copied again |

Ignored as instructed: pages 1, 2, 25 and 26.

## Unsorted

`unsorted/wet-n-joy-unsorted-01.jpg` to `04.jpg` (1080×1920 each) come from page 23. They are vertical frames with no label: the sun in a hazy sky, a girl by a table, pool loungers, and boots with a toy gun. They may be stills from the social reels, but the PDF does not say so.

## Questions for the client

1. **Ruby Hospital:** the slide says "Ruby Hospital", but the ads and newspaper say "Ruby Hall Clinic". Which name should the site use?
2. **Dhruv Global School:** two of the four video stills (temple yoga, and a man with turmeric on his back) don't obviously look like school content. Are they Dhruv films? Please send links or files for all four films.
3. **Dhruv Global School:** the text mentions buses and institutional branding. Are there photos of either?
4. **Marriott Bonvoy and Hyatt:** the images show Park Hyatt Hyderabad (Rika After Dark), The Westin Pune (Asilo Terrace) and Le Méridien Mahabaleshwar. Should these properties be named on the site, and which other properties appear in the page 7 images? Is it fine to show Marriott and Hyatt work in one block?
5. **NWS and Silvogue by Ranka:** which photographs belong to N.W. Shamsett Jewellers and which to Silvogue? The films are Silvogue-branded. Should this be one campaign or two?
6. **NWS:** placement-04 is a printed ad. Which newspaper or magazine was it in? The Femina cover (placement-03) shows a couple rather than the jewellery: what was the feature?
7. **Skinvest:** please send links or files for the two campaign films.
8. **GoEgo:** the PDF only shows each composite beside its source frames. Can you supply the finished composites on their own? Did any of them run anywhere you can show?
9. **Wet n Joy:** the bus ads are branded "Magic Mountain, The Amusement Park, Lonavala". Is that part of Wet n Joy, and should the site mention it?
10. **Wet n Joy:** what are the four vertical frames in `unsorted/`? Do you have the reels themselves? placement-04 (bus close-up) is only 320×698; is there a larger copy?
11. **Big Mishra:** is there an execution text, and where were the boxes sold or the festive campaign shown?
12. **All video:** 26 video stills appear in the PDF. Please send the real files or links (YouTube, Vimeo or Instagram) for each.
13. **All:** do you have higher-resolution copies of the Dhruv composites (720×720)?
