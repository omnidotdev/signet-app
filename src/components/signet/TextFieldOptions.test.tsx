import { afterEach, describe, expect, mock, test } from "bun:test";

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";

import TextFieldOptions from "./TextFieldOptions";

afterEach(cleanup);

describe("TextFieldOptions", () => {
  test("marking a field sensitive offers the format choice and explains it", async () => {
    const onChange = mock();
    const { rerender } = render(
      <TextFieldOptions field={{}} onChange={onChange} />,
    );
    expect(screen.queryByLabelText("Format") === null).toBe(true);

    await act(async () => {
      fireEvent.click(screen.getByText("Sensitive"));
    });
    expect(onChange).toHaveBeenLastCalledWith({ sensitive: true });

    rerender(
      <TextFieldOptions field={{ sensitive: true }} onChange={onChange} />,
    );
    const format = screen.getByLabelText("Format") as HTMLSelectElement;
    expect([...format.options].map((o) => o.text)).toEqual([
      "None",
      "SSN",
      "EIN",
    ]);
    expect(
      screen.getByText(/encrypted, shown masked, and never emailed/),
    ).toBeTruthy();

    fireEvent.change(format, { target: { value: "ein" } });
    expect(onChange).toHaveBeenLastCalledWith({ format: "ein" });
    fireEvent.change(format, { target: { value: "" } });
    expect(onChange).toHaveBeenLastCalledWith({ format: null });
  });

  test("turning sensitive off clears the format", async () => {
    const onChange = mock();
    render(
      <TextFieldOptions
        field={{ sensitive: true, format: "ssn" }}
        onChange={onChange}
      />,
    );
    await act(async () => {
      fireEvent.click(screen.getByText("Sensitive"));
    });
    expect(onChange).toHaveBeenLastCalledWith({
      sensitive: false,
      format: null,
    });
  });

  test("the group links either/or text fields", () => {
    const onChange = mock();
    render(<TextFieldOptions field={{ groupId: "tin" }} onChange={onChange} />);
    const group = screen.getByPlaceholderText("None") as HTMLInputElement;
    expect(group.value).toBe("tin");
    fireEvent.change(group, { target: { value: "" } });
    expect(onChange).toHaveBeenLastCalledWith({ groupId: null });
  });
});
