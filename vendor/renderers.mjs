// github-profile-summary-cards/src/templates/card.ts
import * as d3 from "d3";
import { JSDOM } from "jsdom";
var TITLE_LINE_HEIGHT = 24;
var Card = class {
  constructor(title = "Title", width2 = 1280, height2 = 1024, theme, xPadding = 30, yPadding = 40) {
    this.title = title;
    this.width = width2;
    this.height = height2;
    this.xPadding = xPadding;
    this.yPadding = yPadding;
    const fakeDom = new JSDOM("<!DOCTYPE html><html><body></body></html>");
    this.body = d3.select(fakeDom.window.document).select("body");
    const svgRoot = this.body.append("div").attr("class", "container").append("svg").attr("xmlns", "http://www.w3.org/2000/svg").attr("width", width2).attr("height", height2).attr("viewBox", `0 0 ${this.width} ${this.height}`);
    svgRoot.append("style").html(
      `* {
          font-family: 'Segoe UI', Ubuntu, "Helvetica Neue", Sans-Serif
        }`
    );
    const root = svgRoot.append("g").attr("class", "gpsc-root");
    const strokeWidth = 1;
    root.append("rect").attr("x", 1).attr("y", 1).attr("rx", 5).attr("ry", 5).attr("height", `${(height2 - 2 * strokeWidth) / height2 * 100}%`).attr("width", `${(width2 - 2 * strokeWidth) / width2 * 100}%`).attr("stroke", `${theme.stroke}`).attr("stroke-width", strokeWidth).attr("fill", `${theme.background}`).attr("stroke-opacity", `${theme.strokeOpacity}`);
    const titleLines = this.title === "" ? [] : this.title.split("\n");
    titleLines.forEach((line, i) => {
      root.append("text").attr("x", this.xPadding).attr("y", this.yPadding + i * TITLE_LINE_HEIGHT).attr("class", "gpsc-item").style("--gpsc-i", String(i)).style("font-size", `22px`).style("fill", `${theme.title}`).text(line);
    });
    const bodyOffset = titleLines.length <= 1 ? 40 : 40 + (titleLines.length - 1) * TITLE_LINE_HEIGHT;
    this.svg = root.append("g").attr("transform", `translate(0,${bodyOffset})`);
  }
  getSVG() {
    return this.svg;
  }
  toString() {
    return this.body.select(".container").html();
  }
};

// github-profile-summary-cards/src/templates/productive-time-card.ts
import * as d32 from "d3";
import * as d3Axis from "d3-axis";
function createProductiveCard(chartData, theme, utcOffset, timeZone) {
  const title = timeZone ? `Commits (${timeZone})` : "Commits (UTC " + (utcOffset >= 0 ? "+" : "") + utcOffset.toFixed(2) + ")";
  const card = new Card(title, 340, 200, theme);
  const svg = card.getSVG();
  const chartWidth = card.width - 60;
  const chartHeight = 100;
  const bottomScaleBand = d32.scaleBand().range([0, chartWidth]).padding(0.1);
  const bottomAxis = d3Axis.axisBottom(bottomScaleBand);
  if (chartData.length != 24) {
    throw Error("productive time array size should be 24");
  }
  bottomScaleBand.domain(
    chartData.map(function(_, index, __) {
      return index;
    })
  );
  const yMax = Math.max(
    ...chartData.map(function(d) {
      return d;
    })
  );
  const y = d32.scaleLinear().range([chartHeight, 0]);
  y.domain([0, yMax]);
  y.nice();
  const chartPanel = svg.append("g").attr("color", theme.chart).attr("transform", `translate(${(card.width - chartWidth) / 2 + 5},${card.yPadding / 2})`);
  const xAxis = bottomAxis.tickValues([0, 6, 12, 18, 23]);
  const g = chartPanel.append("g").attr("color", theme.text).attr("transform", `translate(0,${chartHeight})`);
  g.call(xAxis);
  g.select(".domain").attr(
    "d",
    `M${0 - bottomScaleBand(1) + bottomScaleBand(0) + bottomScaleBand.bandwidth()},0.5H${chartWidth}.5`
  );
  chartPanel.append("g").attr("color", theme.text).attr(
    "transform",
    `translate(${0 - bottomScaleBand(1) + bottomScaleBand(0) + bottomScaleBand.bandwidth()},0)`
  ).call(d32.axisLeft(y).ticks(5));
  chartPanel.selectAll(".bar").data(chartData).enter().append("rect").attr("class", "bar").style("--gpsc-i", (_, index) => String(index)).attr("fill", theme.chart).attr("x", function(_, index) {
    return bottomScaleBand(index);
  }).attr("y", function(d) {
    return y(Number(d));
  }).attr("width", bottomScaleBand.bandwidth()).attr("height", function(d) {
    return chartHeight - y(Number(d));
  });
  chartPanel.append("g").append("text").text("per day hour").attr("y", 130).attr("x", 220).style("fill", theme.text).style("font-size", `10px`);
  return card.toString();
}

// github-profile-summary-cards/src/templates/donut-chart-card.ts
import * as d33 from "d3";
function createDonutChartCard(title, data, theme) {
  const pie3 = d33.pie().value(function(d) {
    return d.value;
  });
  const pieData = pie3(data);
  const card = new Card(title, 340, 200, theme);
  const margin = 10;
  const radius = (Math.min(card.width, card.height) - 2 * margin - card.yPadding) / 2;
  const arc3 = d33.arc().outerRadius(radius - 10).innerRadius(radius / 2);
  const svg = card.getSVG();
  const panel = svg.append("g").attr("transform", `translate(${card.xPadding + margin},${0})`);
  const labelHeight = 14;
  panel.selectAll(null).data(pieData).enter().append("rect").attr("y", (d) => labelHeight * d.index * 1.8 + card.height / 2 - radius - 12).attr("width", labelHeight).attr("height", labelHeight).attr("class", "gpsc-item").style("--gpsc-i", (d) => String(d.index)).attr("fill", (pieData2) => pieData2.data.color).attr("stroke", `${theme.background}`).style("stroke-width", "1px");
  panel.selectAll(null).data(pieData).enter().append("text").text((d) => {
    return d.data.name;
  }).attr("x", labelHeight * 1.2).attr("y", (d) => labelHeight * d.index * 1.8 + card.height / 2 - radius).attr("class", "gpsc-item").style("--gpsc-i", (d) => String(d.index)).style("fill", theme.text).style("font-size", `${labelHeight}px`);
  const g = svg.append("g").attr(
    "transform",
    `translate( ${card.width - radius - margin - card.xPadding}, ${(card.height - card.yPadding) / 2} )`
  ).selectAll(".arc").data(pieData).enter().append("g").attr("class", "arc").style("--gpsc-i", (d) => String(d.index));
  g.append("path").attr("d", arc3).style("fill", function(pieData2) {
    return pieData2.data.color;
  }).attr("stroke", `${theme.background}`).style("stroke-width", "2px");
  return card.toString();
}

// github-profile-3d-contrib/src/create-svg.ts
import * as d37 from "d3";
import { JSDOM as JSDOM2 } from "jsdom";

// github-profile-3d-contrib/src/create-3d-contrib.ts
import * as d34 from "d3";

// github-profile-3d-contrib/src/utils.ts
var toIsoDate = (date) => date.toISOString().substring(0, 10);
var inertThousandSeparator = (value) => {
  if (value <= 9999) {
    return value.toFixed(0);
  }
  return value.toFixed(0).replace(/(\d)(?=(\d\d\d)+(?!\d))/g, "$1 ");
};
var toScale = (value) => {
  if (value <= 9999) {
    return value.toFixed(0);
  } else if (value <= 999999) {
    return Math.floor(value / 1e3).toFixed(0) + "K";
  } else {
    return "1M+";
  }
};
var toFixed = (value) => +value.toFixed(2);

// github-profile-3d-contrib/src/create-3d-contrib.ts
var ANGLE = 30;
var toEpochDays = (date) => Math.floor(date.getTime() / (24 * 60 * 60 * 1e3));
var addNormalColor = (path2, contribLevel, panel) => {
  path2.attr("class", `cont-${panel}-${contribLevel}`);
};
var decideSeasonPatternNo = (date) => {
  const sunday = new Date(date.getTime());
  sunday.setDate(sunday.getDate() - sunday.getDay());
  const month = sunday.getUTCMonth();
  const dayOfMonth = sunday.getUTCDate();
  const diff = dayOfMonth <= 7 ? 0 : dayOfMonth <= 14 ? 1 : dayOfMonth <= 21 ? 2 : dayOfMonth <= 28 ? 3 : 4;
  switch (month + 1) {
    case 9:
      return 0 + diff;
    case 10:
    case 11:
      return 4;
    case 12:
      return 5 + diff;
    case 1:
    case 2:
      return 9;
    case 3:
      return 10 + diff;
    case 4:
    case 5:
      return 14;
    case 6:
      return 15 + diff;
    case 7:
    case 8:
    default:
      return 19;
  }
};
var addSeasonColor = (path2, contribLevel, panel, date) => {
  const pattern = decideSeasonPatternNo(date);
  path2.attr("class", `cont-${panel}-p${pattern}-${contribLevel}`);
};
var addRainbowColor = (path2, contribLevel, panel, settings, week) => {
  const className = `rb-l${contribLevel}-${panel}`;
  const offsetHue = week * settings.hueRatio;
  const normalizedHue = (offsetHue % 360 + 360) % 360;
  const durationSeconds = parseFloat(settings.duration);
  const delaySeconds = -(normalizedHue / 360) * durationSeconds;
  path2.attr("class", className).attr(
    "style",
    `animation-delay:${delaySeconds.toFixed(3)}s`
  );
};
var addBitmapPattern = (path2, contributionLevel, panel) => {
  path2.attr("fill", `url(#pattern_${contributionLevel}_${panel})`);
};
var atan = (value) => Math.atan(value) * 360 / 2 / Math.PI;
var addPatternForBitmap = (defs, panelPattern, contributionLevel, panel) => {
  const width2 = Math.max(1, panelPattern.width);
  const height2 = Math.max(1, panelPattern.bitmap.length);
  const pattern = defs.append("pattern").attr("id", `pattern_${contributionLevel}_${panel}`).attr("x", 0).attr("y", 0).attr("width", width2).attr("height", height2).attr("patternUnits", "userSpaceOnUse");
  pattern.append("rect").attr("x", 0).attr("y", 0).attr("width", width2).attr("height", height2).attr("class", `cont-${panel}-bg-${contributionLevel}`);
  const path2 = d34.path();
  for (const [y, bitmapValue] of panelPattern.bitmap.entries()) {
    const bitmap = typeof bitmapValue === "string" ? parseInt(bitmapValue, 16) : bitmapValue;
    for (let x = 0; x < width2; x++) {
      if ((bitmap & 1 << width2 - x - 1) !== 0) {
        path2.rect(x, y, 1, 1);
      }
    }
  }
  pattern.append("path").attr("stroke", "none").attr("class", `cont-${panel}-fg-${contributionLevel}`).attr("d", path2.toString());
};
var addDefines = (svg, settings) => {
  if (settings.type === "bitmap") {
    const defs = svg.append("defs");
    for (const [contribLevel, info] of settings.contribPatterns.entries()) {
      addPatternForBitmap(defs, info.top, contribLevel, "top");
      addPatternForBitmap(defs, info.left, contribLevel, "left");
      addPatternForBitmap(defs, info.right, contribLevel, "right");
    }
  }
};
var create3DContrib = (svg, userInfo, x, y, width2, height2, settings, isForcedAnimation = false) => {
  if (userInfo.contributionCalendar.length === 0) {
    return;
  }
  const firstDate = userInfo.contributionCalendar[0].date;
  const sundayOfFirstWeek = toEpochDays(firstDate) - firstDate.getUTCDay();
  const weekcount = Math.ceil(
    (userInfo.contributionCalendar.length + firstDate.getUTCDay()) / 7
  );
  const dx = width2 / 64;
  const dy = dx * Math.tan(ANGLE * (2 * Math.PI / 360));
  const dxx = dx * 0.9;
  const dyy = dy * 0.9;
  const offsetX = dx * 7;
  const offsetY = height2 - (weekcount + 7) * dy;
  const group = svg.append("g");
  userInfo.contributionCalendar.forEach((cal) => {
    const week = Math.floor(
      (toEpochDays(cal.date) - sundayOfFirstWeek) / 7
    );
    const dayOfWeek = cal.date.getUTCDay();
    const baseX = offsetX + (week - dayOfWeek) * dx;
    const baseY = offsetY + (week + dayOfWeek) * dy;
    const calHeight = Math.log10(cal.contributionCount / 20 + 1) * 144 + 3;
    const contribLevel = cal.contributionLevel;
    const isAnimate = settings.growingAnimation || isForcedAnimation;
    const bar = group.append("g").attr(
      "transform",
      `translate(${toFixed(baseX)} ${toFixed(
        baseY - calHeight
      )})`
    );
    if (isAnimate && contribLevel !== 0) {
      bar.append("animateTransform").attr("attributeName", "transform").attr("type", "translate").attr(
        "values",
        `${toFixed(baseX)} ${toFixed(
          baseY - 3
        )};${toFixed(baseX)} ${toFixed(
          baseY - calHeight
        )}`
      ).attr("dur", "3s").attr("repeatCount", "1");
    }
    const widthTop = settings.type === "bitmap" ? Math.max(1, settings.contribPatterns[contribLevel].top.width) : dxx;
    const topPanel = bar.append("rect").attr("stroke", "none").attr("x", 0).attr("y", 0).attr("width", toFixed(widthTop)).attr("height", toFixed(widthTop)).attr(
      "transform",
      `skewY(${-ANGLE}) skewX(${toFixed(
        atan(dxx / 2 / dyy)
      )}) scale(${toFixed(dxx / widthTop)} ${toFixed(
        2 * dyy / widthTop
      )})`
    );
    if (settings.type === "normal") {
      addNormalColor(topPanel, contribLevel, "top");
    } else if (settings.type === "season") {
      addSeasonColor(topPanel, contribLevel, "top", cal.date);
    } else if (settings.type === "rainbow") {
      addRainbowColor(topPanel, contribLevel, "top", settings, week);
    } else if (settings.type === "bitmap") {
      addBitmapPattern(topPanel, contribLevel, "top");
    }
    const widthLeft = settings.type === "bitmap" ? Math.max(1, settings.contribPatterns[contribLevel].left.width) : dxx;
    const scaleLeft = Math.sqrt(dxx ** 2 + dyy ** 2) / widthLeft;
    const heightLeft = calHeight / scaleLeft;
    const leftPanel = bar.append("rect").attr("stroke", "none").attr("x", 0).attr("y", 0).attr("width", toFixed(widthLeft)).attr("height", toFixed(heightLeft)).attr(
      "transform",
      `skewY(${ANGLE}) scale(${toFixed(
        dxx / widthLeft
      )} ${toFixed(scaleLeft)})`
    );
    if (settings.type === "normal") {
      addNormalColor(leftPanel, contribLevel, "left");
    } else if (settings.type === "season") {
      addSeasonColor(leftPanel, contribLevel, "left", cal.date);
    } else if (settings.type === "rainbow") {
      addRainbowColor(leftPanel, contribLevel, "left", settings, week);
    } else if (settings.type === "bitmap") {
      addBitmapPattern(leftPanel, contribLevel, "left");
    }
    if (isAnimate && contribLevel !== 0) {
      leftPanel.append("animate").attr("attributeName", "height").attr(
        "values",
        `${toFixed(3 / scaleLeft)};${toFixed(heightLeft)}`
      ).attr("dur", "3s").attr("repeatCount", "1");
    }
    const widthRight = settings.type === "bitmap" ? Math.max(
      1,
      settings.contribPatterns[contribLevel].right.width
    ) : dxx;
    const scaleRight = Math.sqrt(dxx ** 2 + dyy ** 2) / widthRight;
    const heightRight = calHeight / scaleRight;
    const rightPanel = bar.append("rect").attr("stroke", "none").attr("x", 0).attr("y", 0).attr("width", toFixed(widthRight)).attr("height", toFixed(heightRight)).attr(
      "transform",
      `translate(${toFixed(dxx)} ${toFixed(
        dyy
      )}) skewY(${-ANGLE}) scale(${toFixed(
        dxx / widthRight
      )} ${toFixed(scaleRight)})`
    );
    if (settings.type === "normal") {
      addNormalColor(rightPanel, contribLevel, "right");
    } else if (settings.type === "season") {
      addSeasonColor(rightPanel, contribLevel, "right", cal.date);
    } else if (settings.type === "rainbow") {
      addRainbowColor(rightPanel, contribLevel, "right", settings, week);
    } else if (settings.type === "bitmap") {
      addBitmapPattern(rightPanel, contribLevel, "right");
    }
    if (isAnimate && contribLevel !== 0) {
      rightPanel.append("animate").attr("attributeName", "height").attr(
        "values",
        `${toFixed(3 / scaleRight)};${toFixed(
          heightRight
        )}`
      ).attr("dur", "3s").attr("repeatCount", "1");
    }
  });
};

// github-profile-3d-contrib/src/create-pie-language.ts
import * as d35 from "d3";
var OTHER_NAME = "other";
var OTHER_COLOR = "#444444";
var createPieLanguage = (svg, userInfo, x, y, width2, height2, settings, isForcedAnimation) => {
  if (userInfo.totalContributions === 0) {
    return;
  }
  const languages = userInfo.contributesLanguage.slice(0, 5);
  const sumContrib = languages.map((lang) => lang.contributions).reduce((a, b) => a + b, 0);
  const otherContributions = userInfo.totalCommitContributions - sumContrib;
  if (0 < otherContributions) {
    languages.push({
      language: OTHER_NAME,
      color: OTHER_COLOR,
      contributions: otherContributions
    });
  }
  const isAnimate = settings.growingAnimation || isForcedAnimation;
  const animeSteps = 5;
  const animateOpacity = (num) => Array(languages.length + animeSteps).fill("").map((d, i) => i < num ? 0 : Math.min((i - num) / animeSteps, 1)).join(";");
  const radius = height2 / 2;
  const margin = radius / 10;
  const row = 8;
  const offset = (row - languages.length) / 2 + 0.5;
  const fontSize = height2 / row / 1.5;
  const pie3 = d35.pie().value((d) => d.contributions).sortValues(null);
  const pieData = pie3(languages);
  const group = svg.append("g").attr("transform", `translate(${x}, ${y})`);
  const groupLabel = group.append("g").attr("transform", `translate(${radius * 2.1}, ${0})`);
  const markers = groupLabel.selectAll(null).data(pieData).enter().append("rect").attr("x", 0).attr("y", (d) => (d.index + offset) * (height2 / row) - fontSize / 2).attr("width", fontSize).attr("height", fontSize).attr("fill", (d) => d.data.color).attr("class", "stroke-bg").attr("stroke-width", "1px");
  if (isAnimate) {
    markers.append("animate").attr("attributeName", "fill-opacity").attr("values", (d, i) => animateOpacity(i)).attr("dur", "3s").attr("repeatCount", "1");
  }
  const labels = groupLabel.selectAll(null).data(pieData).enter().append("text").attr("dominant-baseline", "middle").text((d) => d.data.language).attr("x", fontSize * 1.2).attr("y", (d) => (d.index + offset) * (height2 / row)).attr("class", "fill-fg").attr("font-size", `${fontSize}px`);
  if (isAnimate) {
    labels.append("animate").attr("attributeName", "fill-opacity").attr("values", (d, i) => animateOpacity(i)).attr("dur", "3s").attr("repeatCount", "1");
  }
  const arc3 = d35.arc().outerRadius(radius - margin).innerRadius(radius / 2);
  const paths = group.append("g").attr("transform", `translate(${radius}, ${radius})`).selectAll(null).data(pieData).enter().append("path").attr("d", arc3).style("fill", (d) => d.data.color).attr("class", "stroke-bg").attr("stroke-width", "2px");
  paths.append("title").text((d) => `${d.data.language} ${d.data.contributions}`);
  if (isAnimate) {
    paths.append("animate").attr("attributeName", "fill-opacity").attr("values", (d, i) => animateOpacity(i)).attr("dur", "3s").attr("repeatCount", "1");
  }
};

// github-profile-3d-contrib/src/create-radar-contrib.ts
var rangeLabels = ["1", "10", "100", "1K", "10K"];
var levels = rangeLabels.length;
var radians = 2 * Math.PI;
var toLevel = (value) => {
  if (value < 1) {
    return 0.8;
  }
  const result = Math.log10(value);
  return Math.min(result, 5) + 1;
};
var createRadarContrib = (svg, userInfo, x, y, width2, height2, settings, isForcedAnimation) => {
  const radius = height2 / 2 * 0.8;
  const cx = width2 / 2;
  const cy = height2 / 2 * 1.1;
  const isAnimate = settings.growingAnimation || isForcedAnimation;
  const commitLabel = settings.l10n ? settings.l10n.commit : "Commit";
  const issueLabel = settings.l10n ? settings.l10n.issue : "Issue";
  const pullReqLabel = settings.l10n ? settings.l10n.pullreq : "PullReq";
  const reviewLabel = settings.l10n ? settings.l10n.review : "Review";
  const repoLabel = settings.l10n ? settings.l10n.repo : "Repo";
  const data = [
    {
      name: commitLabel,
      value: userInfo.totalCommitContributions
    },
    {
      name: issueLabel,
      value: userInfo.totalIssueContributions
    },
    {
      name: pullReqLabel,
      value: userInfo.totalPullRequestContributions
    },
    {
      name: reviewLabel,
      value: userInfo.totalPullRequestReviewContributions
    },
    {
      name: repoLabel,
      value: userInfo.totalRepositoryContributions
    }
  ];
  const total = data.length;
  const posX = (level, num) => toFixed(
    radius * (level / levels) * Math.sin(num / total * radians)
  );
  const posY = (level, num) => toFixed(
    radius * (level / levels) * -Math.cos(num / total * radians)
  );
  const group = svg.append("g").attr(
    "transform",
    `translate(${toFixed(x + cx)}, ${toFixed(y + cy)})`
  );
  for (let j = 0; j < levels; j++) {
    group.selectAll(null).data(data).enter().append("line").attr("x1", (d, i) => posX(j + 1, i)).attr("y1", (d, i) => posY(j + 1, i)).attr("x2", (d, i) => posX(j + 1, i + 1)).attr("y2", (d, i) => posY(j + 1, i + 1)).attr("class", "stroke-weak").style("stroke-dasharray", "4 4").style("stroke-width", "1px");
  }
  group.selectAll(null).data(rangeLabels).enter().append("text").text((d) => d).style("font-size", `${toFixed(radius / 12)}px`).attr("text-anchor", "start").attr("dominant-baseline", "auto").attr("x", toFixed(radius / 50)).attr("y", (d, i) => toFixed(-radius * ((i + 1) / levels))).attr("class", "fill-weak");
  const axis = group.selectAll(null).data(data).enter().append("g").attr("class", "axis");
  axis.append("line").attr("x1", (d, i) => posX(1, i)).attr("y1", (d, i) => posY(1, i)).attr("x2", (d, i) => posX(levels, i)).attr("y2", (d, i) => posY(levels, i)).attr("class", "stroke-weak").style("stroke-dasharray", "4 4").style("stroke-width", "1px");
  axis.append("text").text((d) => d.name).style("font-size", `${toFixed(radius / 7.5)}px`).attr("text-anchor", "middle").attr("dominant-baseline", "middle").attr("x", (d, i) => posX(1.25 * levels, i)).attr("y", (d, i) => posY(1.17 * levels, i)).attr("class", "fill-fg").append("title").text((d) => d.value);
  const points = data.map((d) => toLevel(d.value)).map((level, i) => `${posX(level, i)},${posY(level, i)}`).join(" ");
  const radar = group.append("polygon").attr("class", "radar").attr("points", points);
  if (isAnimate) {
    const level0 = toLevel(0);
    const points0 = data.map((d, i) => `${posX(level0, i)},${posY(level0, i)}`).join(" ");
    radar.append("animate").attr("attributeName", "points").attr("values", `${points0};${points}`).attr("dur", "3s").attr("repeatCount", "1");
  }
};

// github-profile-3d-contrib/src/create-css-colors.ts
import * as d36 from "d3";
var DARKER_RIGHT = 1;
var DARKER_LEFT = 0.5;
var DARKER_TOP = 0;
var createColors = (settings) => {
  const cssColors = [];
  cssColors.push(
    `.fill-fg { fill: ${settings.foregroundColor}; }`,
    `.stroke-fg { stroke: ${settings.foregroundColor}; }`,
    `.fill-bg { fill: ${settings.backgroundColor}; }`,
    `.stroke-bg { stroke: ${settings.backgroundColor}; }`
  );
  if (settings.type == "normal" || settings.type == "season" || settings.type == "rainbow" || settings.type == "bitmap") {
    cssColors.push(`.fill-strong { fill: ${settings.strongColor}; }`);
  }
  if (settings.type != "pie_lang_only") {
    cssColors.push(
      `.fill-weak { fill: ${settings.weakColor}; }`,
      `.stroke-weak { stroke: ${settings.weakColor}; }`
    );
    cssColors.push(
      ".radar {",
      "stroke-width: 4px;",
      `stroke: ${settings.radarColor};`,
      `fill: ${settings.radarColor};`,
      `fill-opacity: 0.5;`,
      "}"
    );
  }
  if (settings.type == "normal") {
    settings.contribColors.forEach((color, i) => {
      const topColor = d36.rgb(color).darker(DARKER_TOP).toString();
      const leftColor = d36.rgb(color).darker(DARKER_LEFT).toString();
      const rightColor = d36.rgb(color).darker(DARKER_RIGHT).toString();
      cssColors.push(
        `.cont-top-${i} { fill: ${topColor}; }`,
        `.cont-left-${i} { fill: ${leftColor}; }`,
        `.cont-right-${i} { fill: ${rightColor}; }`
      );
    });
  }
  if (settings.type == "season") {
    let n = 0;
    const interpolator1 = d36.interpolate(
      settings.contribColors1,
      settings.contribColors2
    );
    const interpolator2 = d36.interpolate(
      settings.contribColors2,
      settings.contribColors3
    );
    const interpolator3 = d36.interpolate(
      settings.contribColors3,
      settings.contribColors4
    );
    const interpolator4 = d36.interpolate(
      settings.contribColors4,
      settings.contribColors1
    );
    [interpolator2, interpolator3, interpolator4, interpolator1].forEach(
      (interpolator) => {
        [
          interpolator(0.2),
          interpolator(0.4),
          interpolator(0.6),
          interpolator(0.8),
          interpolator(1)
        ].forEach((colors) => {
          colors.forEach((color, i) => {
            const topColor = d36.rgb(color).darker(DARKER_TOP).toString();
            const leftColor = d36.rgb(color).darker(DARKER_LEFT).toString();
            const rightColor = d36.rgb(color).darker(DARKER_RIGHT).toString();
            cssColors.push(
              `.cont-top-p${n}-${i} { fill: ${topColor}; }`,
              `.cont-left-p${n}-${i} { fill: ${leftColor}; }`,
              `.cont-right-p${n}-${i} { fill: ${rightColor}; }`
            );
          });
          n++;
        });
      }
    );
  }
  if (settings.type == "bitmap") {
    settings.contribPatterns.forEach((pattern, i) => {
      const topBack = pattern.top.backgroundColor;
      const topFore = pattern.top.foregroundColor;
      const rightBack = pattern.right.backgroundColor ? pattern.right.backgroundColor : d36.rgb(topBack).darker(DARKER_RIGHT).toString();
      const rightFore = pattern.right.foregroundColor ? pattern.right.foregroundColor : d36.rgb(topFore).darker(DARKER_RIGHT).toString();
      const leftBack = pattern.left.backgroundColor ? pattern.left.backgroundColor : d36.rgb(topBack).darker(DARKER_LEFT).toString();
      const leftFore = pattern.left.foregroundColor ? pattern.left.foregroundColor : d36.rgb(topFore).darker(DARKER_LEFT).toString();
      cssColors.push(
        `.cont-top-bg-${i} { fill: ${topBack}; }`,
        `.cont-top-fg-${i} { fill: ${topFore}; }`,
        `.cont-right-bg-${i} { fill: ${rightBack}; }`,
        `.cont-right-fg-${i} { fill: ${rightFore}; }`,
        `.cont-left-bg-${i} { fill: ${leftBack}; }`,
        `.cont-left-fg-${i} { fill: ${leftFore}; }`
      );
    });
  }
  if (settings.type == "rainbow") {
    const hues = [0, 60, 120, 180, 240, 300, 360];
    const darkerList = [
      ["top", DARKER_TOP],
      ["left", DARKER_LEFT],
      ["right", DARKER_RIGHT]
    ];
    for (let level = 0; level < settings.contribLightness.length; level++) {
      const lightness = settings.contribLightness[level];
      for (const [faceName, darker] of darkerList) {
        const className = `rb-l${level}-${faceName}`;
        cssColors.push(
          `.${className}{animation:${className} ${settings.duration} linear infinite;}`
        );
        const stops = hues.map((hue, i) => {
          const pct = (i / (hues.length - 1) * 100).toFixed(2);
          const fill = d36.rgb(
            `hsl(${hue},${settings.saturation},${lightness})`
          ).darker(darker).toString();
          return `${pct}%{fill:${fill}}`;
        }).join("");
        cssColors.push(`@keyframes ${className}{${stops}}`);
      }
    }
  }
  return cssColors.join("\n");
};
var createCssColors = (settings) => {
  const cssColors = [];
  cssColors.push(createColors(settings));
  if ("darkMode" in settings && settings.darkMode) {
    cssColors.push(
      "@media (prefers-color-scheme: dark) {",
      createColors(settings.darkMode),
      "}"
    );
  }
  return cssColors.join("\n");
};

// github-profile-3d-contrib/src/create-svg.ts
var width = 1280;
var height = 850;
var pieHeight = 200 * 1.3;
var pieWidth = pieHeight * 2;
var radarWidth = 400 * 1.3;
var radarHeight = radarWidth * 3 / 4;
var radarX = width - radarWidth - 40;
var createSvg = (userInfo, settings, isForcedAnimation) => {
  let svgWidth = width;
  let svgHeight = height;
  if (settings.type === "pie_lang_only") {
    svgWidth = pieWidth;
    svgHeight = pieHeight;
  } else if (settings.type === "radar_contrib_only") {
    svgWidth = radarWidth;
    svgHeight = radarHeight;
  }
  const fakeDom = new JSDOM2(
    '<!DOCTYPE html><html><body><div class="container"></div></body></html>'
  );
  const container = d37.select(fakeDom.window.document).select(".container");
  const svg = container.append("svg").attr("xmlns", "http://www.w3.org/2000/svg").attr("width", svgWidth).attr("height", svgHeight).attr("viewBox", `0 0 ${svgWidth} ${svgHeight}`);
  svg.append("style").html(
    [
      '* { font-family: "Ubuntu", "Helvetica", "Arial", sans-serif; }',
      createCssColors(settings)
    ].join("\n")
  );
  addDefines(svg, settings);
  svg.append("rect").attr("x", 0).attr("y", 0).attr("width", svgWidth).attr("height", svgHeight).attr("class", "fill-bg");
  if (settings.type === "pie_lang_only") {
    createPieLanguage(
      svg,
      userInfo,
      0,
      0,
      pieWidth,
      pieHeight,
      settings,
      isForcedAnimation
    );
  } else if (settings.type === "radar_contrib_only") {
    createRadarContrib(
      svg,
      userInfo,
      0,
      0,
      radarWidth,
      radarHeight,
      settings,
      isForcedAnimation
    );
  } else {
    create3DContrib(
      svg,
      userInfo,
      0,
      0,
      width,
      height,
      settings,
      isForcedAnimation
    );
    createRadarContrib(
      svg,
      userInfo,
      radarX,
      70,
      radarWidth,
      radarHeight,
      settings,
      isForcedAnimation
    );
    createPieLanguage(
      svg,
      userInfo,
      40,
      height - pieHeight - 70,
      pieWidth,
      pieHeight,
      settings,
      isForcedAnimation
    );
    const group = svg.append("g");
    const positionXContrib = width * 3 / 10;
    const positionYContrib = height - 20;
    group.append("text").style("font-size", "32px").style("font-weight", "bold").attr("x", positionXContrib).attr("y", positionYContrib).attr("text-anchor", "end").text(inertThousandSeparator(userInfo.totalContributions)).attr("class", "fill-strong");
    const contribLabel = settings.l10n ? settings.l10n.contrib : "contributions";
    group.append("text").style("font-size", "24px").attr("x", positionXContrib + 10).attr("y", positionYContrib).attr("text-anchor", "start").attr("text-anchor", "start").text(contribLabel).attr("class", "fill-fg");
    const positionXStar = width * 5 / 10;
    const positionYStar = positionYContrib;
    group.append("g").attr(
      "transform",
      `translate(${positionXStar - 32}, ${positionYStar - 28}), scale(2)`
    ).append("path").attr("fill-rule", "evenodd").attr(
      "d",
      "M8 .25a.75.75 0 01.673.418l1.882 3.815 4.21.612a.75.75 0 01.416 1.279l-3.046 2.97.719 4.192a.75.75 0 01-1.088.791L8 12.347l-3.766 1.98a.75.75 0 01-1.088-.79l.72-4.194L.818 6.374a.75.75 0 01.416-1.28l4.21-.611L7.327.668A.75.75 0 018 .25zm0 2.445L6.615 5.5a.75.75 0 01-.564.41l-3.097.45 2.24 2.184a.75.75 0 01.216.664l-.528 3.084 2.769-1.456a.75.75 0 01.698 0l2.77 1.456-.53-3.084a.75.75 0 01.216-.664l2.24-2.183-3.096-.45a.75.75 0 01-.564-.41L8 2.694v.001z"
    ).attr("class", "fill-fg");
    group.append("text").style("font-size", "32px").style("font-weight", "bold").attr("x", positionXStar + 10).attr("y", positionYStar).attr("text-anchor", "start").text(toScale(userInfo.totalStargazerCount)).attr("class", "fill-fg").append("title").text(userInfo.totalStargazerCount);
    const positionXFork = width * 6 / 10;
    const positionYFork = positionYContrib;
    group.append("g").attr(
      "transform",
      `translate(${positionXFork - 32}, ${positionYFork - 28}), scale(2)`
    ).append("path").attr("fill-rule", "evenodd").attr(
      "d",
      "M5 3.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm0 2.122a2.25 2.25 0 10-1.5 0v.878A2.25 2.25 0 005.75 8.5h1.5v2.128a2.251 2.251 0 101.5 0V8.5h1.5a2.25 2.25 0 002.25-2.25v-.878a2.25 2.25 0 10-1.5 0v.878a.75.75 0 01-.75.75h-4.5A.75.75 0 015 6.25v-.878zm3.75 7.378a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm3-8.75a.75.75 0 100-1.5.75.75 0 000 1.5z"
    ).attr("class", "fill-fg");
    group.append("text").style("font-size", "32px").style("font-weight", "bold").attr("x", positionXFork + 4).attr("y", positionYFork).attr("text-anchor", "start").text(toScale(userInfo.totalForkCount)).attr("class", "fill-fg").append("title").text(userInfo.totalForkCount);
    const startDate = userInfo.contributionCalendar[0].date;
    const endDate = userInfo.contributionCalendar[userInfo.contributionCalendar.length - 1].date;
    const period = `${toIsoDate(startDate)} / ${toIsoDate(
      endDate
    )}`;
    group.append("text").style("font-size", "16px").attr("x", width - 20).attr("y", 20).attr("dominant-baseline", "hanging").attr("text-anchor", "end").text(period).attr("class", "fill-weak");
  }
  return container.html();
};
export {
  createDonutChartCard,
  createProductiveCard,
  createSvg
};
