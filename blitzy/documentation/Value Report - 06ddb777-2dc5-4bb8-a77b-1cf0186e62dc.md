# 1. Value Delivered

Your team can now put an items screen in front of real users without the failure modes that send those users back to a blank page. When the items service stumbles for a moment the application waits and tries again on its own; when a failure is bad enough that the page cannot draw, it shows a plain message and a way back in; anything typed into the form is checked before it is sent, so an invalid item never travels to the server; and every save, change and removal tells the person who made it whether it landed. Producing those four layers — planning them, building them, testing them, reviewing them and correcting what the review turned up — would have held one of your engineers for 1.9 working weeks if they had done it with an AI coding assistant. With Blitzy that engineer stayed free for your other work: your team approved the plan before the work began and reviews the result once it is done.

```mermaid
%%{init: {"theme": "base", "fontFamily": "Inter, Segoe UI, Helvetica, Arial, sans-serif", "layout": "dagre", "htmlLabels": true, "flowchart": {"theme": "base", "look": "classic", "htmlLabels": true, "padding": 3, "nodeSpacing": 16, "rankSpacing": 22, "diagramPadding": 2, "wrappingWidth": 200}, "themeVariables": {"fontSize": "15px", "primaryColor": "#F4F1FE", "primaryTextColor": "#333333", "primaryBorderColor": "#F4F1FE", "lineColor": "#5B39F3"}, "themeCSS": ".nodeLabel { display: block; box-sizing: border-box; width: 172px; padding: 10px 0 } .nodeLabel b { display: block; font-size: 28px; line-height: 34px; font-weight: 600; color: #5B39F3 }"}}%%
flowchart LR
    tile0["<b>75</b>engineer-hours"] ~~~ tile1["<b>$7,500</b>cost avoided"] ~~~ tile2["<b>15 hours</b>Blitzy run time"]
```

**Who the work holds, and for how long.** One block is one engineer for one calendar week.

```mermaid
%%{init: {"theme": "base", "fontFamily": "Inter, Segoe UI, Helvetica, Arial, sans-serif", "gantt": {"displayMode": "compact", "useWidth": 600, "barHeight": 16, "barGap": 0, "topPadding": 28, "leftPadding": 184, "rightPadding": 28, "gridLineStartPadding": 4, "fontSize": 15, "sectionFontSize": 15, "topAxis": true}, "themeVariables": {"taskBkgColor": "#2D1C77", "activeTaskBkgColor": "#5B39F3", "taskTextOutsideColor": "#333333", "taskTextDarkColor": "#333333", "sectionBkgColor": "#FFFFFF", "altSectionBkgColor": "#FFFFFF", "sectionBkgColor2": "#FFFFFF", "titleColor": "#333333", "textColor": "#666666"}, "themeCSS": ".task { stroke: #FFFFFF; stroke-width: 2px; rx: 3px } .active0 { stroke-width: 0 } .taskText, .taskTextOutsideRight, .taskTextOutsideLeft, .grid .tick, .grid ~ .grid .domain { display: none } .grid .domain { display: block; stroke: #FFFFFF; stroke-width: 3000px } .grid ~ .grid .tick { display: block } .grid .tick line { stroke: #E4DEFD } .grid .tick text { font-size: 12px; transform: translateY(-5px) } .activeText0 { display: block } .activeText0:not(.taskTextOutsideRight) { fill: #FFFFFF !important } .sectionTitle0 { transform: translateX(-10px) } .task1 { transform: translateY(8px) } .task2 { transform: translateY(16px) } .task3 { transform: translateY(24px) } .sectionTitle1 { transform: translate(-10px, 8px) } .sectionTitle2 { transform: translate(-10px, 16px) } .sectionTitle3 { transform: translate(-10px, 24px) }"}}%%
gantt
    dateFormat YYYY-MM-DD
    axisFormat Week %-W
    tickInterval 1week
    weekday monday
    todayMarker off
    section Blitzy, 0.6 days
    none of your engineers :active, 2001-01-01, 14.3h
    section 1 engineer, 13.1 days
    held :2001-01-01, 168h; held :2001-01-08, 146.3h
```

For a team with other work already waiting, that is what this delivery buys. Reliability work is easy to defer and expensive to schedule: it pays off only when something goes wrong, and it holds an engineer off their own work for its whole duration. It arrived here finished, checked and ready for one review, and no one on your team was taken off their own work to produce it.

# 2. What You Can Do Now

Seven capabilities are finished and checked, and each one answers a need your team had before: a list of items that behaves when the service behind it does not, and a greeting script that prints on demand. The hours are what an engineer with an AI coding assistant would have spent on each, and the value is those hours at $100 an hour.

**Completed hours by capability.**

```mermaid
%%{init: {"theme": "base", "fontFamily": "Inter, Segoe UI, Helvetica, Arial, sans-serif", "xyChart": {"width": 600, "height": 266, "showDataLabel": true, "showDataLabelOutsideBar": true, "plotReservedSpacePercent": 45, "xAxis": {"labelFontSize": 15, "labelPadding": 8, "showTick": false, "axisLineWidth": 1}, "yAxis": {"showLabel": false, "showTick": false, "showTitle": false, "showAxisLine": false}}, "themeVariables": {"xyChart": {"backgroundColor": "#FFFFFF", "plotColorPalette": "#5B39F3", "xAxisLabelColor": "#333333", "xAxisLineColor": "#C9C2E8", "dataLabelColor": "#333333"}}, "themeCSS": ".left-axis text { font-size-adjust: 0.52 } .bar-plot-0 text { font-size: 15px; font-weight: 600 } .bar-plot-0 rect { rx: 2px }"}}%%
xychart-beta horizontal
    x-axis ["Add and edit items correctly", "Manage the whole item list", "See at once whether a change saved", "Keep working through flaky API calls", "Build, test and run it locally", "Get a Retry when the page breaks", "Print the greeting on demand"]
    y-axis 0 --> 27
    bar [22, 12, 12, 11, 9, 6, 3]
```

| Capability | What it gives you | Hours | Value |
|---|---|---|---|
| Add and edit items correctly | Anyone adding or changing an item is told which field is wrong and what to do about it before the request is sent. The rules a person is held to on the form are the ones your items service is specified to enforce, so the two cannot drift apart, and the fields, rules, messages and endpoints are written down once for whoever implements that service. | 22 | $2,200 |
| Manage the whole item list | Your team can see its whole collection of items in one place and add, change or remove any of them from there. When the list cannot be loaded, the page says so and offers a way to try again instead of looking empty. | 12 | $1,200 |
| See at once whether a change saved | Whoever saves, changes or removes an item learns immediately whether it worked, so nobody has to guess by scanning the list, and nobody re-submits a change that has already landed to be sure it did. | 12 | $1,200 |
| Keep working through flaky API calls | A momentary failure from your items service is absorbed: the application waits and tries the call again on its own, so a brief blip neither reaches the person using the application nor costs them the change they were making. | 11 | $1,100 |
| Build, test and run it locally | Anyone on your team can get the application running on their own machine from a clean checkout, against a working stand-in for the items service, and can build it and run the checks that guard it before anything is shared with others. | 9 | $900 |
| Get a Retry when the page breaks | A failure that would otherwise leave a blank page now shows a plain message and a way to try again, so someone using the application gets back in without reloading it themselves, and nothing technical appears on that screen. | 6 | $600 |
| Print the greeting on demand | The greeting you asked for prints its exact line from a clean checkout, with no dependency to install and nothing to configure. | 3 | $300 |

# 3. What Is On Your Branch

You own 3,164 billed lines that anyone on your team can read, run and change: an items application for the browser, standing beside the greeting script you asked for, which is still the single line it was. The lines are billed by category, and the table below reports each category's code, comments, removed lines and blank lines exactly as they were counted.

**Billed lines by category.**

```mermaid
%%{init: {"theme": "base", "fontFamily": "Inter, Segoe UI, Helvetica, Arial, sans-serif", "sankey": {"width": 380, "height": 114, "nodeWidth": 8, "nodePadding": 22, "showValues": false, "labelStyle": "outlined", "nodeAlignment": "justify", "linkColor": "#5B39F3"}, "themeVariables": {"mainBkg": "#FFFFFF"}, "themeCSS": ".node:first-child rect { paint-order: stroke; stroke: #FFFFFF; stroke-width: 3000px } .node rect { fill: #5B39F3 } .link { mix-blend-mode: normal !important } .link path { stroke-opacity: 0.35 } .node-labels text { font-size: 15px } .node-labels .sankey-label-bg { font-size: 17px; opacity: 0 }"}}%%
sankey-beta
"3,164 billed lines","Production code, 1,395",1395
"3,164 billed lines","Tests, 1,508",1508
"3,164 billed lines","Test data and fixtures, 261",261
```

The production code is what your team maintains from here. It keeps the item rules and their messages in one place, sends every request through one path that carries the retries, checks what is typed into the form against those same rules, reports each save, change and removal, and catches a failure the rest of the application could not. A change to a rule, a message or a wait is therefore a change in one place, and the comments beside the less obvious parts record why each choice was made, so the next engineer to open them does not have to infer it.

The tests are the larger share of the branch, and they are what lets your team change the application without fear: they pin the rules and the wording the form and the service must agree on, the waits a retry uses, the notifications a save produces, the way the recovery screen behaves, and how the list reacts to each change. The single remaining file is a stand-in for the items service that a maintainer can start on their own machine and tell to fail on demand, so the handling of a bad day can be watched without waiting for a bad day; it never ships with the application.

The 3,164 billed lines are the lines this delivery is charged for. Code, comments and removed lines count toward that figure; blank lines do not.

| Category | Files | Code | Comments | Removed | Blank |
|---|---|---|---|---|---|
| Production code | 23 | 1,098 | 297 | 0 | 156 |
| Tests | 10 | 1,471 | 37 | 0 | 332 |
| Test data and fixtures | 1 | 233 | 28 | 0 | 29 |

# 4. How It Was Proven

Nothing here reached you unchecked. The 75 completed hours include the testing, the reviews and the corrections your own engineers would have carried out themselves, so that effort is part of what the delivery spared them.

**How the work was checked.**

```mermaid
%%{init: {"theme": "base", "fontFamily": "Inter, Segoe UI, Helvetica, Arial, sans-serif", "layout": "dagre", "htmlLabels": true, "flowchart": {"theme": "base", "look": "classic", "htmlLabels": true, "padding": 3, "nodeSpacing": 16, "rankSpacing": 22, "diagramPadding": 2, "wrappingWidth": 200}, "themeVariables": {"fontSize": "15px", "primaryColor": "#F4F1FE", "primaryTextColor": "#333333", "primaryBorderColor": "#F4F1FE", "lineColor": "#5B39F3"}, "themeCSS": ".nodeLabel { display: block; box-sizing: border-box; width: 120px; padding: 10px 0 } .nodeLabel b { display: block; font-size: 28px; line-height: 34px; font-weight: 600; color: #5B39F3 }"}}%%
flowchart LR
    tile0["<b>16</b>reviews"] --> tile1["<b>13</b>test runs"] --> tile2["<b>24</b>issues found"] --> tile3["<b>159</b>tests passing"]
```

Sixteen reviews read the delivered work against the plan your team approved and against the project's own rules, so the choices in it were questioned before you saw them. Thirteen test runs exercised the application the way the people who use it and the systems that talk to it do. Between them the reviews and the runs turned up 24 issues, and each was fixed before delivery, except where the Project Guide records the point as a divergence left to your decision. The 159 tests that pass are what now stands guard over the behaviour the work promised.

What those checks establish for the people who rely on this work: an item that is missing a field or malformed is stopped before it is sent, and the message a person reads comes from the same rule the service applies; a service that fails for a moment recovers without the person noticing; a failure the application cannot recover from still leaves a plain message and a way back in rather than a blank page, with no stack trace or internal detail shown; every save, change and removal reports whether it worked; and the greeting script prints its line exactly, from a clean checkout, with nothing on standard error and a clean exit.

# 5. How We Calculated This

Every figure in this report rests on the following, so you can put in your own rate or your own team and reach your own number.

- **The hours — 75.** These are what an engineer working with an AI coding assistant would need for the completed work, with its testing, review and corrections included, and they are the completed hours the Project Guide states.
- **The cost — $7,500.** Those 75 hours at $100 an hour. It is the engineering cost the work avoided, before the price of Blitzy.
- **The working time — 1.9 working weeks.** Those 75 hours for one engineer working 8 hours a day, 40 hours a week and 2,080 hours a year. That figure counts no weekends; the calendar days below do.
- **The comparison — one engineer, 13.1 calendar days.** An engineer works 8 hours a day on 5 of every 7 calendar days, which spreads 75 hours over 13.1 calendar days and ties that engineer up for all of it.
- **Blitzy's run time — 15 hours, or 0.6 calendar days, and no engineer tied up.** It counts each clock hour in which the run was working and leaves out the hours it waited. It works around the clock, so 24 of those hours are one calendar day.
- **Your own time is not in these figures.** Blitzy ties up no engineer while it works, and the time your team spends approving the plan before the work and reviewing the pull request after it is not counted here.
- **The lines — 3,164.** The lines this delivery is billed for at commit 371148bd05ce72ffe80b0fae68d0603485e5a778. The bill also charges the current Project Guide and this report once each, and those lines are not in the figure above.
