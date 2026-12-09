import type { YearInReviewResponse } from "@/lib/types";
import { Box, Button, Col, Grid, Heading, HStack, Row, Text, VStack } from "rsuite";
import { motion } from "motion/react";
import { ArrowRightIcon, DotIcon } from "lucide-react";
import {
  eachDayOfInterval,
  eachWeekOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  getDaysInYear,
  getWeek,
  isSameMonth,
  startOfMonth,
  startOfWeek
} from "date-fns";
import CountUp from "@/Components/React-Bits/CountUp";

function getMonthDates(year: number, month: number): (Date | null)[][] {
  const monthStr = month.toString().padStart(2, "0");
  const firstDay = startOfMonth(`${year}-${monthStr}-01T00:00:00`);
  const lastDay = endOfMonth(`${year}-${monthStr}-01T00:00:00`);
  const weeks = eachWeekOfInterval({
    start: firstDay,
    end: lastDay
  });
  const output = [];

  for (let i = 0; i < weeks.length; i++) {
    const week = weeks[i];
    let days: any = eachDayOfInterval({
      start: startOfWeek(week),
      end: endOfWeek(week)
    });
    days = days.map((d: Date) => (isSameMonth(d, firstDay) ? d : null));
    output.push(days);
  }

  return output;
}

const ANIMATION_DURATION = 4;

function MiniCalendar({ month, year, activeDates }: { month: number; year: number; activeDates?: string[] }) {
  const dates = getMonthDates(year, month);
  const timePerActiveDate = ANIMATION_DURATION / Math.max(activeDates?.length ?? 0, 1);

  return (
    <Grid width={"fit-content"} margin={0}>
      {dates.map((month, monthI) => (
        <Row key={monthI} gutter={0}>
          {month.map((day, dayI) => {
            let isActive = false;
            let activeDateIndex = null;
            let dateStr: string | null = null;

            if (activeDates && day) {
              dateStr = format(day, "yyyy-MM-dd");
              isActive = activeDates.includes(dateStr);
              if (dateStr) activeDateIndex = activeDates.findIndex((x) => x === dateStr);
            }

            return (
              <motion.div
                initial={{ opacity: isActive ? 0.35 : 0.4, scale: 1 }}
                animate={{ opacity: isActive ? 1 : 0.4, scale: isActive ? 2 : 1 }}
                transition={{
                  duration: timePerActiveDate,
                  delay: isActive && activeDateIndex !== null ? timePerActiveDate * activeDateIndex : 0
                }}
              >
                <Col key={dayI} visibility={!day ? "hidden" : "visible"}>
                  <DotIcon fontSize={20} />
                </Col>
              </motion.div>
            );
          })}
        </Row>
      ))}
    </Grid>
  );
}

export default function CalendarScreen({ data, onNext }: { data: YearInReviewResponse; onNext: () => void }) {
  const months = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const activeDaysByMonth = data.userActiveDays.reduce((counts, date) => {
    counts[Number(date.slice(5, 7)) - 1] += 1;
    return counts;
  }, Array(12).fill(0));
  const mostActiveMonthIndex = activeDaysByMonth.indexOf(Math.max(...activeDaysByMonth));
  const mostActiveMonth = activeDaysByMonth[mostActiveMonthIndex] > 0 ? months[mostActiveMonthIndex] : null;
  const mostActiveMonthName = mostActiveMonth ? format(new Date(2026, mostActiveMonth - 1, 1), "MMMM") : null;

  return (
    <VStack spacing={16} align={"center"}>
      <Text size={"lg"}>
        You were active{" "}
        <CountUp
          from={0}
          to={data.userActiveDays.length}
          mode="count"
          easing="linear"
          format="standard"
          separator=","
          direction="up"
          duration={ANIMATION_DURATION}
          delay={0}
          trigger="view"
          replayOnHover={false}
          className="count-up-text"
          style={{ fontSize: "1.5em", fontWeight: 700 }}
        />{" "}
        day{data.userActiveDays.length === 1 ? "" : "s"} this year
      </Text>

      <Grid fluid>
        <Row gutter={16} style={{ justifyContent: "center" }}>
          {months.map((month) => (
            <Col key={month} width={"fit-content"} style={{ position: "relative" }}>
              <MiniCalendar year={2026} month={month} activeDates={data.userActiveDays} />
              {month === mostActiveMonth && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 1, delay: ANIMATION_DURATION + 1.5 }}
                  style={{
                    position: "absolute",
                    inset: -3,
                    border: "1px solid rgba(120, 124, 126, 0.35)",
                    borderRadius: "var(--rs-radius-sm)",
                    pointerEvents: "none"
                  }}
                >
                  <Text className="calendar-most-active-text">MOST ACTIVE</Text>
                </motion.div>
              )}
            </Col>
          ))}
        </Row>
      </Grid>

      <VStack spacing={4} align={"center"}>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: mostActiveMonthName ? ANIMATION_DURATION + 0.5 : 0 }}
        >
          <Text size={"md"}>
            That's <strong>{Math.floor((data.userActiveDays.length / getDaysInYear("2026")) * 100)}</strong>% of the year
          </Text>
        </motion.div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: mostActiveMonthName ? ANIMATION_DURATION + 1.5 : 0 }}
        >
          <Text size={"md"}>
            Your longest streak was <strong>{data.userLongestActivityStreak}</strong> day{data.userLongestActivityStreak === 1 ? "" : "s"}
          </Text>
        </motion.div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: mostActiveMonthName ? ANIMATION_DURATION + 2.5 : 0 }}
        >
          <Text size={"md"}>
            {mostActiveMonthName ? (
              <>
                You were most active in <strong>{mostActiveMonthName}</strong>
              </>
            ) : (
              "That's too bad :("
            )}
          </Text>
        </motion.div>
      </VStack>

      <Button appearance="primary" size="lg" endIcon={<ArrowRightIcon />} onClick={onNext}>
        Next
      </Button>
    </VStack>
  );
}
