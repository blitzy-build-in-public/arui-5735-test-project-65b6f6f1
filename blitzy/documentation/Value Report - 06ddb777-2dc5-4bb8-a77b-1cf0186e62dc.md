# 1. Value Delivered

Your people can now have the greeting you asked for printed on demand — the words `Welcome to Blitzy`, exactly as you wrote them, with nothing before or after them — from a clean checkout, with nothing to install, nothing to configure and no dependency to manage. The project produced no such greeting before this delivery; it does now. Building it spared your own engineers the 0.5 working days one of them would have spent on it, and that engineer was free for your other work while Blitzy did it.

```mermaid
%%{init: {"theme": "base", "fontFamily": "Inter, Segoe UI, Helvetica, Arial, sans-serif", "layout": "dagre", "htmlLabels": true, "flowchart": {"theme": "base", "look": "classic", "htmlLabels": true, "padding": 3, "nodeSpacing": 16, "rankSpacing": 22, "diagramPadding": 2, "wrappingWidth": 200}, "themeVariables": {"fontSize": "15px", "primaryColor": "#F4F1FE", "primaryTextColor": "#333333", "primaryBorderColor": "#F4F1FE", "lineColor": "#5B39F3"}, "themeCSS": ".nodeLabel { display: block; box-sizing: border-box; width: 172px; padding: 10px 0 } .nodeLabel b { display: block; font-size: 28px; line-height: 34px; font-weight: 600; color: #5B39F3 }"}}%%
flowchart LR
    tile0["<b>4</b>engineer-hours"] ~~~ tile1["<b>$400</b>cost avoided"] ~~~ tile2["<b>2 hours</b>Blitzy run time"]
```

**Who the work holds, and for how long.** One block is one engineer for one calendar day.

```mermaid
%%{init: {"theme": "base", "fontFamily": "Inter, Segoe UI, Helvetica, Arial, sans-serif", "gantt": {"displayMode": "compact", "useWidth": 600, "barHeight": 16, "barGap": 0, "topPadding": 28, "leftPadding": 184, "rightPadding": 28, "gridLineStartPadding": 4, "fontSize": 15, "sectionFontSize": 15, "topAxis": true}, "themeVariables": {"taskBkgColor": "#2D1C77", "activeTaskBkgColor": "#5B39F3", "taskTextOutsideColor": "#333333", "taskTextDarkColor": "#333333", "sectionBkgColor": "#FFFFFF", "altSectionBkgColor": "#FFFFFF", "sectionBkgColor2": "#FFFFFF", "titleColor": "#333333", "textColor": "#666666"}, "themeCSS": ".task { stroke: #FFFFFF; stroke-width: 2px; rx: 3px } .active0 { stroke-width: 0 } .taskText, .taskTextOutsideRight, .taskTextOutsideLeft, .grid .tick, .grid ~ .grid .domain { display: none } .grid .domain { display: block; stroke: #FFFFFF; stroke-width: 3000px } .grid ~ .grid .tick { display: block } .grid .tick line { stroke: #E4DEFD } .grid .tick text { font-size: 12px; transform: translateY(-5px) } .activeText0 { display: block } .activeText0:not(.taskTextOutsideRight) { fill: #FFFFFF !important } .sectionTitle0 { transform: translateX(-10px) } .task1 { transform: translateY(8px) } .task2 { transform: translateY(16px) } .task3 { transform: translateY(24px) } .sectionTitle1 { transform: translate(-10px, 8px) } .sectionTitle2 { transform: translate(-10px, 16px) } .sectionTitle3 { transform: translate(-10px, 24px) }"}}%%
gantt
    dateFormat YYYY-MM-DD
    axisFormat Day %-d
    tickInterval 1day
    weekday monday
    todayMarker off
    section Blitzy, 0.1 days
    none of your engineers :active, 2001-01-01, 2.3h
    section 1 engineer, 0.7 days
    held :2001-01-01, 16.7h
```

Those 0.5 working days are what an engineer working with an AI coding assistant would have been held for, hour by hour, because with an assistant a person starts each piece of work, steers it and then checks what comes back. With Blitzy your team approves the plan before the work and reviews the finished result after it, and your engineers stay on the work you have waiting in between.

For a team with other work already waiting, that is what this delivery is worth: the greeting you asked for is in your hands, and no engineer on your team had to give up the 0.5 working days it would have taken to produce it.

# 2. What You Can Do Now

Everything this delivery adds answers one request: when someone runs the project, the greeting you asked for appears, exactly as written, and nothing else happens. Your requester gets the script they asked for, and anyone who wants to confirm the project runs and produces its greeting gets that answer on demand, from a clean checkout, with nothing to install, configure or connect to.

**Completed hours by capability.**

```mermaid
%%{init: {"theme": "base", "fontFamily": "Inter, Segoe UI, Helvetica, Arial, sans-serif", "xyChart": {"width": 600, "height": 38, "showDataLabel": true, "showDataLabelOutsideBar": true, "plotReservedSpacePercent": 45, "xAxis": {"labelFontSize": 15, "labelPadding": 8, "showTick": false, "axisLineWidth": 1}, "yAxis": {"showLabel": false, "showTick": false, "showTitle": false, "showAxisLine": false}}, "themeVariables": {"xyChart": {"backgroundColor": "#FFFFFF", "plotColorPalette": "#5B39F3", "xAxisLabelColor": "#333333", "xAxisLineColor": "#C9C2E8", "dataLabelColor": "#333333"}}, "themeCSS": ".left-axis text { font-size-adjust: 0.52 } .bar-plot-0 text { font-size: 15px; font-weight: 600 } .bar-plot-0 rect { rx: 2px }"}}%%
xychart-beta horizontal
    x-axis ["Print the requested greeting"]
    y-axis 0 --> 5
    bar [4]
```

| Capability | What it gives you | Hours | Value |
|---|---|---|---|
| Print the requested greeting | Your requester, and anyone else who needs the greeting produced, gets it the moment they ask for it: exactly the words requested, with nothing extra alongside them. There is nothing to install, configure or connect to before it runs, no input for anyone to get wrong, and a run leaves nothing behind to tidy up. | 4 | $400 |

The whole of the 4 completed hours is this one outcome; nothing in the delivery does anything else.

# 3. What Is On Your Branch

What you now own is everything the project runs on: 1 billed line, held in a single source file at the repository root, and every line of it is production code. The delivery bills 1 line in all. Code, comments and removed lines are billed; blank lines are not.

| Category | Files | Code | Comments | Removed | Blank |
|---|---|---|---|---|---|
| Production code | 1 | 1 | 0 | 0 | 0 |

Production code is what the product itself runs with, and here it is also the whole of what a maintainer will ever have to read: one statement that writes the greeting, with no function, class, configuration file or dependency around it. Anyone who wants the wording changed reads the entire program in the one line that holds it and changes that line. There is nothing else in the repository that refers to it, and no build, installation or manifest to keep in step with the change.

# 4. How It Was Proven

The work reached you already checked, and that checking is part of what your engineers were spared: the 4 completed hours include the testing, review and corrections one of your own engineers would have done, so the effort you did not spend covers the proof as well as the writing.

**How the work was checked.**

```mermaid
%%{init: {"theme": "base", "fontFamily": "Inter, Segoe UI, Helvetica, Arial, sans-serif", "layout": "dagre", "htmlLabels": true, "flowchart": {"theme": "base", "look": "classic", "htmlLabels": true, "padding": 3, "nodeSpacing": 16, "rankSpacing": 22, "diagramPadding": 2, "wrappingWidth": 200}, "themeVariables": {"fontSize": "15px", "primaryColor": "#F4F1FE", "primaryTextColor": "#333333", "primaryBorderColor": "#F4F1FE", "lineColor": "#5B39F3"}, "themeCSS": ".nodeLabel { display: block; box-sizing: border-box; width: 172px; padding: 10px 0 } .nodeLabel b { display: block; font-size: 28px; line-height: 34px; font-weight: 600; color: #5B39F3 }"}}%%
flowchart LR
    tile0["<b>7</b>reviews"] --> tile1["<b>5</b>test runs"]
```

Seven reviews went over the delivered code. A review reads the finished code against the plan the work was agreed to and against the rules the project works to, so each one asks whether what was built is the work that was asked for. Five test runs exercised the product. A test run drives the product the way its users and the other systems that will read its output do, so each one asks whether it behaves as claimed when it is actually run.

Between them, the reviews and the test runs established what the people who rely on this need to know: that running the project produces the greeting you asked for, character for character, and nothing besides it; that nothing is reported as a fault while it runs; that it finishes by reporting success; and that running it leaves the repository exactly as it found it.

# 5. How We Calculated This

Every figure in this report rests on the statements below, so you can put in your own rate or your own team and reach your own figure.

- **The 4 engineer-hours** are what one engineer working with an AI coding assistant would need for the completed work, with its testing, review and corrections included. They are the completed hours the Project Guide states.
- **The $400 avoided** is those 4 hours at $100 an hour. It is the engineering cost you avoided, before the price of Blitzy.
- **The 0.5 working days** is those 4 hours for one engineer who works 8 hours a day, 40 hours a week and 2,080 hours a year. Working time counts no weekends; the calendar days in the comparison do.
- **The calendar days for an engineer** assume each engineer works 8 hours a day on 5 of every 7 calendar days, which is why the 4 hours behind this delivery occupy 0.7 calendar days for one engineer.
- **Blitzy ties up no engineer while the run works.** The time your team spends approving the plan before the run and reviewing the pull request after it is not counted in this report.
- **The 2 hours of run time** count each clock hour in which the run was working and leave out the hours it waited. Blitzy works around the clock, so 24 of those hours are one calendar day, which is the 0.1 calendar days shown against Blitzy.
- **The 1 billed line** is what this delivery is billed for at commit `2fc30c2`. The bill also charges the current Project Guide and the current Value Report once each, and those lines are not in this report's figures.

