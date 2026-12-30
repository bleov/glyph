import { pb } from "@/main";

const events = {
  capture: (type: string, data?: any) => {
    pb.collection("events").create({
      user: pb.authStore?.record?.id,
      type,
      data
    });
  }
};

export default events;
